import { describe, expect, it } from 'vitest'
import * as T from './taller/logic'
import * as P from './peluqueria/logic'
import * as S from './sushi/logic'

// Jueves 3 de diciembre de 2026, 12:00
const AHORA = new Date(2026, 11, 3, 12, 0)
const MANANA = '2026-12-04' // viernes

describe('Taller', () => {
  const base: T.Borrador = { fecha: MANANA, hora: '09:00', servicios: ['aceite'], matricula: '1234 bcd', coche: 'Seat Ibiza', nombre: 'Ana', telefono: '600111222', espera: true }

  it('valida matrículas actuales y provinciales', () => {
    expect(T.matriculaValida('1234 BCD')).toBe(true)
    expect(T.matriculaValida('M-1234-AB')).toBe(true)
    expect(T.matriculaValida('1234 ABC')).toBe(false) // vocales no existen en las actuales
    expect(T.matriculaValida('12AB')).toBe(false)
  })

  it('crea la cita con duración y código, y normaliza la matrícula', () => {
    const r = T.crearCita(T.vacio(), { ...base, servicios: ['frenos', 'aceite'] }, AHORA, 'a')
    expect(r.ok && [r.result.codigo, r.result.minutos, r.result.matricula]).toEqual(['TRN-0001', 150, '1234BCD'])
  })

  it('solo hay 2 elevadores: la tercera cita solapada no cabe', () => {
    let s = T.vacio()
    for (const [i, m] of ['1111BBB', '2222CCC'].entries()) {
      const r = T.crearCita(s, { ...base, matricula: m, servicios: ['frenos'] }, AHORA, 'op' + i)
      if (!r.ok) throw new Error(r.error)
      s = r.state
    }
    // 09:30 solapa con las dos de 09:00 (duran 90 min)
    const r = T.crearCita(s, { ...base, hora: '09:30', matricula: '3333DDD' }, AHORA, 'x')
    expect(r.ok).toBe(false)
    // 10:30 ya está libre
    expect(T.crearCita(s, { ...base, hora: '10:30', matricula: '3333DDD' }, AHORA, 'y').ok).toBe(true)
  })

  it('no deja empezar un trabajo largo justo antes del cierre ni en fin de semana', () => {
    expect(T.validar({ ...base, hora: '13:30', servicios: ['frenos'] }, [], AHORA).hora).toBeTruthy()
    expect(T.validar({ ...base, fecha: '2026-12-05' }, [], AHORA).fecha).toMatch(/fines de semana/)
  })

  it('el seguimiento avanza en orden y no se puede cancelar con el coche dentro', () => {
    const r = T.crearCita(T.vacio(), base, AHORA, 'a')
    if (!r.ok) throw new Error()
    const a = T.avanzar(r.state, 'TRN-0001', 'confirmada', AHORA)
    expect(a.ok && a.result.estado).toBe('en_taller')
    if (!a.ok) throw new Error()
    expect(T.avanzar(a.state, 'TRN-0001', 'confirmada', AHORA).ok).toBe(false) // doble clic / otra pestaña
    expect(T.cancelar(a.state, 'TRN-0001', '1234 BCD', AHORA).ok).toBe(false)
  })
})

describe('Peluquería', () => {
  const base: P.Borrador = { fecha: MANANA, hora: '10:00', servicios: ['corte'], profesionalId: P.CUALQUIERA, nombre: 'Ana', telefono: '600111222' }

  it('solo ofrece profesionales que hacen todos los servicios', () => {
    expect(P.capaces(['mechas']).map(p => p.id)).toEqual(['laura'])
    expect(P.capaces(['mechas', 'barba'])).toEqual([])
    expect(P.validar({ ...base, servicios: ['barba'], profesionalId: 'laura' }, [], AHORA).profesionalId).toBeTruthy()
  })

  it('con «cualquiera» reparte entre quien esté libre', () => {
    let s = P.vacio()
    const asignados: string[] = []
    for (let i = 0; i < 3; i++) {
      const r = P.crearCita(s, { ...base, telefono: '60011122' + i }, AHORA, 'op' + i)
      if (!r.ok) throw new Error(r.error)
      s = r.state
      asignados.push(r.result.profesionalId)
    }
    expect(new Set(asignados).size).toBe(3)
    // Ya no queda nadie para un corte a las 10:00
    expect(P.crearCita(s, base, AHORA, 'x').ok).toBe(false)
  })

  it('respeta la duración: unas mechas bloquean a Laura dos horas', () => {
    const r = P.crearCita(P.vacio(), { ...base, servicios: ['mechas'], profesionalId: 'laura' }, AHORA, 'a')
    if (!r.ok) throw new Error()
    expect(P.estaLibre(r.state.citas, 'laura', MANANA, 11 * 60 + 45, 15)).toBe(false)
    expect(P.estaLibre(r.state.citas, 'laura', MANANA, 12 * 60, 15)).toBe(true)
  })

  it('cerrado domingo y lunes', () => {
    expect(P.validar({ ...base, fecha: '2026-12-07' }, [], AHORA).fecha).toMatch(/lunes/)
  })
})

describe('Sushi', () => {
  const base: S.Borrador = { fecha: '2026-12-03', hora: '13:00', lineas: [{ platoId: 'n-salmon', cantidad: 2 }], nombre: 'Ana', telefono: '600111222', notas: '' }

  it('filtra por alérgenos, vegetariano y picante', () => {
    const f = { ...S.sinFiltros(), sin: ['pescado' as const] }
    expect(S.CARTA.filter(p => S.pasaFiltros(p, f)).some(p => p.alergenos.includes('pescado'))).toBe(false)
    expect(S.pasaFiltros(S.plato('u-dragon')!, { ...S.sinFiltros(), sinPicante: true })).toBe(false)
    expect(S.pasaFiltros(S.plato('gyozas')!, { ...S.sinFiltros(), soloVeg: true })).toBe(false)
    expect(S.pasaFiltros(S.plato('u-california')!, { ...S.sinFiltros(), texto: 'CALIFORNIA' })).toBe(true)
  })

  it('el carrito suma, resta y elimina', () => {
    let ls = S.cambiarCantidad([], 'edamame', 1)
    ls = S.cambiarCantidad(ls, 'edamame', 1)
    expect(S.total(ls)).toBe(900)
    ls = S.cambiarCantidad(ls, 'edamame', -2)
    expect(ls).toEqual([])
  })

  it('exige 30 minutos de margen y respeta el máximo por franja', () => {
    expect(S.validar(base, [], new Date(2026, 11, 3, 12, 45)).hora).toMatch(/30 minutos/) // a las 12:45, las 13:00 no llegan
    expect(S.validar(base, [], AHORA).hora).toBeUndefined()
    let s = S.vacio()
    for (let i = 0; i < S.CONFIG.pedidosPorFranja; i++) {
      const r = S.crearPedido(s, { ...base, hora: '14:00', telefono: '60011122' + i }, AHORA, 'op' + i)
      if (!r.ok) throw new Error(r.error)
      s = r.state
    }
    const r = S.crearPedido(s, { ...base, hora: '14:00' }, AHORA, 'x')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/completa/)
  })

  it('guarda el precio de la carta, no el que venga del carrito', () => {
    const r = S.crearPedido(S.vacio(), { ...base, hora: '14:00', lineas: [{ platoId: 'n-salmon', cantidad: 2 }, { platoId: 'no-existe', cantidad: 3 }] }, AHORA, 'a')
    expect(r.ok && [r.result.total, r.result.lineas.length]).toEqual([960, 1])
  })

  it('el texto de WhatsApp lleva código, líneas y total', () => {
    const r = S.crearPedido(S.vacio(), { ...base, hora: '14:00' }, AHORA, 'a')
    if (!r.ok) throw new Error()
    const t = S.textoWhatsApp(r.result, 'hoy')
    expect(t).toContain('KZ-0001')
    expect(t).toContain('2 × Nigiri de salmón')
    expect(t).toMatch(/Total: 9,60/)
  })
})
