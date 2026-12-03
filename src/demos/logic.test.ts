import { describe, expect, it } from 'vitest'
import * as R from './reservas/logic'
import * as P from './presupuesto/logic'
import * as E from './espera/logic'
import { isoFecha } from '../lib/store'

// Jueves 3 de diciembre de 2026, 12:00
const AHORA = new Date(2026, 11, 3, 12, 0)
const hoy = isoFecha(AHORA)
const manana = isoFecha(new Date(2026, 11, 4))

describe('Reservas', () => {
  const base: R.Borrador = { fecha: manana, hora: '14:00', personas: 4, nombre: 'Ana', telefono: '600111222', notas: '' }

  it('acepta una reserva válida y le da código', () => {
    const r = R.crearReserva(R.vacio(), base, AHORA, 'a')
    expect(r.ok && r.result.codigo).toBe('TLE-0001')
  })

  it('rechaza horas pasadas, días cerrados y fuera de plazo', () => {
    expect(R.validar({ ...base, fecha: hoy, hora: '11:00' }, [], AHORA).hora).toBeTruthy()
    expect(R.validar({ ...base, fecha: hoy, hora: '13:00' }, [], AHORA).hora).toBeUndefined()
    expect(R.validar({ ...base, fecha: '2026-12-07' }, [], AHORA).fecha).toMatch(/cerrados/) // lunes
    expect(R.validar({ ...base, fecha: '2027-01-30' }, [], AHORA).fecha).toBeTruthy()
  })

  it('no supera el aforo de la franja y lo libera al cancelar', () => {
    let s = R.vacio()
    for (let i = 0; i < 2; i++) {
      const r = R.crearReserva(s, { ...base, personas: 10, telefono: '60011122' + i }, AHORA, 'op' + i)
      if (!r.ok) throw new Error(r.error)
      s = r.state
    }
    const lleno = R.crearReserva(s, { ...base, personas: 1 }, AHORA, 'x')
    expect(lleno.ok).toBe(false)
    if (!lleno.ok) expect(lleno.error).toMatch(/quedan 0/)
    const c = R.cancelar(s, 'tle-0001', '600 111 220')
    expect(c.ok).toBe(true)
    if (c.ok) expect(R.libres(c.state.reservas, manana, '14:00')).toBe(10)
  })

  it('reintentar la misma operación no duplica', () => {
    const r1 = R.crearReserva(R.vacio(), base, AHORA, 'mismo')
    if (!r1.ok) throw new Error()
    const r2 = R.crearReserva(r1.state, base, AHORA, 'mismo')
    expect(r2.ok && r2.state.reservas.length).toBe(1)
  })
})

describe('Presupuesto por m²', () => {
  const e: P.Entrada = { trabajoId: 'paredes', superficie: '50', estadoId: 'bueno', cambioColor: false, pinturaCliente: false }

  it('calcula superficie × tarifa con IVA', () => {
    const c = P.calcular(e)!
    expect(c.subtotal).toBe(45000)
    expect(c.aplicaMinimo).toBe(false)
    expect(c.iva).toBe(9450)
    expect(c.total).toBe(54450)
  })

  it('aplica el mínimo en trabajos pequeños', () => {
    const c = P.calcular({ ...e, superficie: '10' })!
    expect(c.subtotal).toBe(9000)
    expect(c.aplicaMinimo).toBe(true)
    expect(c.base).toBe(P.TARIFAS.minimo)
  })

  it('aplica recargos y descuento por m² en orden', () => {
    const c = P.calcular({ ...e, estadoId: 'regular', cambioColor: true, pinturaCliente: true })!
    // 900 → +15 % = 1035 → +10 % = 1139 (redondeo) → −300 = 839
    expect(c.precioFinalM2).toBe(839)
  })

  it('no calcula con superficies inválidas', () => {
    for (const v of ['', '0', '4', '1001', '12.5', 'abc', '-20']) expect(P.calcular({ ...e, superficie: v })).toBeNull()
  })

  it('guarda una instantánea que no cambia si cambian las tarifas', () => {
    const r = P.crearSolicitud(P.vacio(), e, { nombre: 'Ana', telefono: '600111222', email: '', cp: '28001' }, AHORA, 'op')
    if (!r.ok) throw new Error(r.error)
    const antes = r.result.instantanea.total
    P.TARIFAS.trabajos[0].precioM2 = 5000
    expect(r.state.solicitudes[0].instantanea.total).toBe(antes)
    P.TARIFAS.trabajos[0].precioM2 = 900
  })
})

describe('Lista de espera', () => {
  const tel = (n: number) => `60000000${n}`
  function lista(grupoId: string, n: number) {
    let s = E.vacio()
    for (let i = 0; i < n; i++) {
      const r = E.inscribir(s, { grupoId, nombre: 'P' + i, telefono: tel(i) }, new Date(AHORA.getTime() + i * 1000), 'op' + i)
      if (!r.ok) throw new Error(r.error)
      s = r.state
    }
    return s
  }

  it('ordena por llegada y recalcula al cancelar alguien de delante', () => {
    let s = lista('torno', 3)
    expect(E.posicion(s, 'TB-0003')).toBe(3)
    const r = E.transicionar(s, 'TB-0001', 'cancelada')
    if (!r.ok) throw new Error()
    s = r.state
    expect(E.posicion(s, 'TB-0003')).toBe(2)
  })

  it('no admite inscripciones con la lista completa', () => {
    const s = lista('esmaltes', 4)
    const r = E.inscribir(s, { grupoId: 'esmaltes', nombre: 'X', telefono: '611222333' }, AHORA, 'z')
    expect(r.ok).toBe(false)
  })

  it('cambiar de grupo ocupa la plaza nueva, libera la anterior y va al final', () => {
    let s = lista('torno', 2)
    const r0 = E.inscribir(s, { grupoId: 'modelado', nombre: 'M', telefono: '699999999' }, AHORA, 'm')
    if (!r0.ok) throw new Error()
    s = r0.state
    const r = E.cambiarGrupo(s, 'TB-0001', tel(0), 'modelado', 1, new Date(AHORA.getTime() + 60000))
    if (!r.ok) throw new Error(r.error)
    expect(E.ocupadas(r.state, 'torno')).toBe(1)
    expect(E.ocupadas(r.state, 'modelado')).toBe(2)
    expect(E.posicion(r.state, 'TB-0001')).toBe(2)
  })

  it('un cambio rechazado deja todo como estaba', () => {
    let s = lista('torno', 1)
    for (let i = 0; i < 4; i++) {
      const r = E.inscribir(s, { grupoId: 'esmaltes', nombre: 'E' + i, telefono: '61000000' + i }, AHORA, 'e' + i)
      if (r.ok) s = r.state
    }
    const copia = structuredClone(s)
    expect(E.cambiarGrupo(s, 'TB-0001', tel(0), 'esmaltes', 1, AHORA).ok).toBe(false) // lleno
    expect(E.cambiarGrupo(s, 'TB-0001', tel(0), 'modelado', 7, AHORA).ok).toBe(false) // versión vieja
    expect(s).toEqual(copia)
  })

  it('volver a la fila conserva el lugar; transiciones no permitidas se rechazan', () => {
    let s = lista('torno', 3)
    for (const d of ['plaza_ofrecida', 'en_espera'] as const) {
      const r = E.transicionar(s, 'TB-0001', d)
      if (!r.ok) throw new Error()
      s = r.state
    }
    expect(E.posicion(s, 'TB-0001')).toBe(1)
    expect(E.transicionar(s, 'TB-0002', 'inscrita').ok).toBe(false)
  })
})
