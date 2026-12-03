import { codigo, isoFecha, soloDigitos, type Resultado } from '../../lib/store'

export const CONFIG = {
  negocio: 'Taberna La Esquina',
  aforoPorFranja: 20,
  maxPersonas: 10,
  diasVista: 14,
  diasCerrado: [1], // lunes
  franjas: {
    Comida: ['13:00', '13:30', '14:00', '14:30', '15:00'],
    Cena: ['20:30', '21:00', '21:30', '22:00'],
  } as Record<string, string[]>,
}
export const HORAS = Object.values(CONFIG.franjas).flat()

export type Reserva = {
  codigo: string
  fecha: string
  hora: string
  personas: number
  nombre: string
  telefono: string
  notas: string
  estado: 'confirmada' | 'cancelada'
  creada: string
  op?: string
}
export type EstadoReservas = { version: 1; contador: number; reservas: Reserva[] }
export type Borrador = Pick<Reserva, 'fecha' | 'hora' | 'personas' | 'nombre' | 'telefono' | 'notas'>
export type Errores = Partial<Record<keyof Borrador, string>>

export const vacio = (): EstadoReservas => ({ version: 1, contador: 0, reservas: [] })
export const esEstado = (x: unknown): x is EstadoReservas =>
  !!x && typeof x === 'object' && (x as EstadoReservas).version === 1 && Array.isArray((x as EstadoReservas).reservas)

export function dias(hoy: Date) {
  return Array.from({ length: CONFIG.diasVista }, (_, i) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i)
    return { fecha: isoFecha(d), cerrado: CONFIG.diasCerrado.includes(d.getDay()) }
  })
}

export const ocupadas = (rs: Reserva[], fecha: string, hora: string) =>
  rs.filter(r => r.estado === 'confirmada' && r.fecha === fecha && r.hora === hora).reduce((s, r) => s + r.personas, 0)

export const libres = (rs: Reserva[], fecha: string, hora: string) => CONFIG.aforoPorFranja - ocupadas(rs, fecha, hora)

const minutos = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return a * 60 + b
}

export function horaPasada(fecha: string, hora: string, ahora: Date) {
  if (fecha !== isoFecha(ahora)) return false
  return minutos(hora) <= ahora.getHours() * 60 + ahora.getMinutes()
}

export function validar(b: Borrador, rs: Reserva[], ahora: Date): Errores {
  const e: Errores = {}
  const dia = dias(ahora).find(d => d.fecha === b.fecha)
  if (!b.fecha) e.fecha = 'Elige un día.'
  else if (!dia) e.fecha = `Solo aceptamos reservas para los próximos ${CONFIG.diasVista} días.`
  else if (dia.cerrado) e.fecha = 'Ese día estamos cerrados.'

  if (!Number.isInteger(b.personas) || b.personas < 1) e.personas = 'Indica cuántas personas venís.'
  else if (b.personas > CONFIG.maxPersonas) e.personas = `Para más de ${CONFIG.maxPersonas} personas, llámanos.`

  if (!b.hora) e.hora = 'Elige una hora.'
  else if (!HORAS.includes(b.hora)) e.hora = 'Esa hora no está disponible.'
  else if (b.fecha && horaPasada(b.fecha, b.hora, ahora)) e.hora = 'Esa hora ya ha pasado.'
  else if (b.fecha && !e.personas && libres(rs, b.fecha, b.hora) < b.personas)
    e.hora = `A esa hora solo quedan ${Math.max(0, libres(rs, b.fecha, b.hora))} plazas.`

  if (!b.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (b.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(b.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  if (b.notas.length > 200) e.notas = 'Máximo 200 caracteres.'
  return e
}

/** Crea la reserva revalidando el aforo contra el estado guardado. Reintentar con el mismo op no duplica. */
export function crearReserva(s: EstadoReservas, b: Borrador, ahora: Date, op: string): Resultado<EstadoReservas, Reserva> {
  const previa = s.reservas.find(r => r.op === op)
  if (previa) return { ok: true, state: s, result: previa }
  const errores = validar(b, s.reservas, ahora)
  const primero = Object.values(errores)[0]
  if (primero) return { ok: false, error: primero }
  const contador = s.contador + 1
  const r: Reserva = {
    ...b,
    nombre: b.nombre.trim(),
    notas: b.notas.trim(),
    codigo: codigo('TLE', contador),
    estado: 'confirmada',
    creada: ahora.toISOString(),
    op,
  }
  return { ok: true, state: { ...s, contador, reservas: [...s.reservas, r] }, result: r }
}

export const buscar = (s: EstadoReservas, cod: string, tel: string) =>
  s.reservas.find(r => r.codigo === cod.trim().toUpperCase() && soloDigitos(r.telefono) === soloDigitos(tel))

export function cancelar(s: EstadoReservas, cod: string, tel: string): Resultado<EstadoReservas, Reserva> {
  const r = buscar(s, cod, tel)
  if (!r) return { ok: false, error: 'No encontramos una reserva con ese código y teléfono.' }
  if (r.estado === 'cancelada') return { ok: false, error: 'Esa reserva ya estaba cancelada.' }
  const actualizada: Reserva = { ...r, estado: 'cancelada' }
  return {
    ok: true,
    state: { ...s, reservas: s.reservas.map(x => (x.codigo === r.codigo ? actualizada : x)) },
    result: actualizada,
  }
}

const NOMBRES = ['Lucía Prueba', 'Andrés Ejemplo', 'Marta Demo', 'Jorge Ficticio', 'Elena Muestra', 'Pablo Prueba', 'Sara Ejemplo', 'Diego Demo']

export function datosEjemplo(ahora: Date): EstadoReservas {
  let s = vacio()
  let n = 0
  for (const d of dias(ahora).slice(0, 6)) {
    if (d.cerrado) continue
    for (const hora of ['14:00', '14:30', '21:00', '21:30']) {
      if (horaPasada(d.fecha, hora, ahora)) continue
      for (let k = 0; k < 3; k++) {
        const personas = 2 + ((n * 7) % 5)
        if (libres(s.reservas, d.fecha, hora) < personas) continue
        const b: Borrador = { fecha: d.fecha, hora, personas, nombre: NOMBRES[n % NOMBRES.length], telefono: `600 000 ${String(100 + n).padStart(3, '0')}`, notas: n % 4 === 0 ? 'Trona para bebé' : '' }
        const r = crearReserva(s, b, ahora, 'ejemplo-' + n)
        if (r.ok) s = r.state
        n++
      }
    }
  }
  return s
}
