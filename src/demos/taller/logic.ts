import { aHora, aMinutos, codigo, minutosAhoraSiHoy, proximosDias, soloDigitos, type Resultado } from '../../lib/store'

export const CONFIG = {
  negocio: 'Talleres Ruedas Norte',
  elevadores: 2,
  diasVista: 12,
  diasCerrado: [0, 6], // domingo y sábado
  turnos: [
    { nombre: 'Mañana', inicio: '09:00', fin: '14:00' },
    { nombre: 'Tarde', inicio: '15:30', fin: '19:00' },
  ],
  paso: 30,
  maxMinutos: 240,
}

export type Servicio = { id: string; nombre: string; minutos: number; desde: number; detalle: string }

/** Precios en céntimos, IVA incluido. */
export const SERVICIOS: Servicio[] = [
  { id: 'aceite', nombre: 'Cambio de aceite y filtros', minutos: 60, desde: 6900, detalle: 'Aceite, filtro de aceite y filtro de aire' },
  { id: 'preitv', nombre: 'Revisión pre-ITV', minutos: 60, desde: 3500, detalle: 'Luces, frenos, emisiones y holguras' },
  { id: 'frenos', nombre: 'Pastillas de freno', minutos: 90, desde: 8900, detalle: 'Eje delantero, mano de obra incluida' },
  { id: 'neumaticos', nombre: 'Montaje de 4 neumáticos', minutos: 30, desde: 4000, detalle: 'Montaje, válvulas y equilibrado' },
  { id: 'diagnosis', nombre: 'Diagnosis electrónica', minutos: 30, desde: 3000, detalle: 'Lectura de averías y testigos' },
  { id: 'aire', nombre: 'Carga de aire acondicionado', minutos: 60, desde: 5500, detalle: 'Prueba de fugas y recarga de gas' },
]

export type EstadoCita = 'confirmada' | 'en_taller' | 'reparando' | 'listo' | 'entregado' | 'cancelada'
export const PASOS: EstadoCita[] = ['confirmada', 'en_taller', 'reparando', 'listo', 'entregado']
export const NOMBRE_ESTADO: Record<EstadoCita, string> = {
  confirmada: 'Cita confirmada',
  en_taller: 'Coche recibido',
  reparando: 'En reparación',
  listo: 'Listo para recoger',
  entregado: 'Entregado',
  cancelada: 'Cancelada',
}

export type Cita = {
  codigo: string
  fecha: string
  hora: string
  servicios: string[]
  minutos: number
  matricula: string
  coche: string
  nombre: string
  telefono: string
  espera: boolean
  estado: EstadoCita
  historial: { estado: EstadoCita; en: string }[]
  creada: string
  op?: string
}
export type EstadoTaller = { version: 1; contador: number; citas: Cita[] }
export type Borrador = Pick<Cita, 'fecha' | 'hora' | 'servicios' | 'matricula' | 'coche' | 'nombre' | 'telefono' | 'espera'>
export type Errores = Partial<Record<keyof Borrador, string>>

export const vacio = (): EstadoTaller => ({ version: 1, contador: 0, citas: [] })
export const esEstado = (x: unknown): x is EstadoTaller =>
  !!x && typeof x === 'object' && (x as EstadoTaller).version === 1 && Array.isArray((x as EstadoTaller).citas)

export const dias = (hoy: Date) => proximosDias(hoy, CONFIG.diasVista, CONFIG.diasCerrado)

export const duracion = (ids: string[]) => SERVICIOS.filter(s => ids.includes(s.id)).reduce((t, s) => t + s.minutos, 0)
export const precioDesde = (ids: string[]) => SERVICIOS.filter(s => ids.includes(s.id)).reduce((t, s) => t + s.desde, 0)

/** Matrícula sin espacios ni guiones, en mayúsculas. Acepta la actual (1234 BCD) y la provincial (M-1234-AB). */
export const normalizarMatricula = (m: string) => m.toUpperCase().replace(/[\s-]/g, '')
export const matriculaValida = (m: string) => {
  const n = normalizarMatricula(m)
  return /^\d{4}[BCDFGHJKLMNPRSTVWXYZ]{3}$/.test(n) || /^[A-Z]{1,2}\d{4}[A-Z]{1,2}$/.test(n)
}
export const mostrarMatricula = (m: string) => {
  const n = normalizarMatricula(m)
  return /^\d{4}[A-Z]{3}$/.test(n) ? `${n.slice(0, 4)} ${n.slice(4)}` : n
}

const activas = (cs: Cita[], fecha: string) => cs.filter(c => c.fecha === fecha && c.estado !== 'cancelada')

/** Coches en el taller durante el bloque que empieza en `min`. */
export function ocupacion(cs: Cita[], fecha: string, min: number) {
  return activas(cs, fecha).filter(c => aMinutos(c.hora) <= min && min < aMinutos(c.hora) + c.minutos).length
}

/** Horas de inicio en las que caben `minutos` seguidos dentro del mismo turno, con algún elevador libre. */
export function horasLibres(cs: Cita[], fecha: string, minutos: number, ahora: Date) {
  const pasado = minutosAhoraSiHoy(fecha, ahora)
  const out: { hora: string; turno: string; libre: boolean }[] = []
  for (const t of CONFIG.turnos) {
    const ini = aMinutos(t.inicio)
    const fin = aMinutos(t.fin)
    for (let m = ini; m + Math.max(minutos, CONFIG.paso) <= fin; m += CONFIG.paso) {
      let libre = m > pasado
      for (let b = m; libre && b < m + Math.max(minutos, CONFIG.paso); b += CONFIG.paso)
        if (ocupacion(cs, fecha, b) >= CONFIG.elevadores) libre = false
      out.push({ hora: aHora(m), turno: t.nombre, libre })
    }
  }
  return out
}

export function validar(b: Borrador, cs: Cita[], ahora: Date): Errores {
  const e: Errores = {}
  const mins = duracion(b.servicios)
  if (b.servicios.length === 0) e.servicios = 'Elige al menos un servicio.'
  else if (mins > CONFIG.maxMinutos) e.servicios = 'Son muchos trabajos para una cita. Llámanos y lo organizamos.'

  const dia = dias(ahora).find(d => d.fecha === b.fecha)
  if (!b.fecha) e.fecha = 'Elige un día.'
  else if (!dia) e.fecha = `Solo damos cita para los próximos ${CONFIG.diasVista} días.`
  else if (dia.cerrado) e.fecha = 'Los fines de semana el taller está cerrado.'

  if (!b.hora) e.hora = 'Elige una hora.'
  else if (b.fecha && !e.servicios && !e.fecha) {
    const h = horasLibres(cs, b.fecha, mins, ahora).find(x => x.hora === b.hora)
    if (!h) e.hora = 'Con esos servicios, a esa hora no da tiempo antes del cierre.'
    else if (!h.libre) e.hora = 'Esa hora ya no está disponible.'
  }

  if (!matriculaValida(b.matricula)) e.matricula = 'Escribe la matrícula, por ejemplo 1234 BCD.'
  if (b.coche.trim().length < 2) e.coche = 'Indica marca y modelo.'
  else if (b.coche.length > 50) e.coche = 'Máximo 50 caracteres.'
  if (!b.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (b.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(b.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  return e
}

export function crearCita(s: EstadoTaller, b: Borrador, ahora: Date, op: string): Resultado<EstadoTaller, Cita> {
  const previa = s.citas.find(c => c.op === op)
  if (previa) return { ok: true, state: s, result: previa }
  const primero = Object.values(validar(b, s.citas, ahora))[0]
  if (primero) return { ok: false, error: primero }
  const contador = s.contador + 1
  const c: Cita = {
    ...b,
    servicios: SERVICIOS.filter(x => b.servicios.includes(x.id)).map(x => x.id),
    minutos: duracion(b.servicios),
    matricula: normalizarMatricula(b.matricula),
    coche: b.coche.trim(),
    nombre: b.nombre.trim(),
    codigo: codigo('TRN', contador),
    estado: 'confirmada',
    historial: [{ estado: 'confirmada', en: ahora.toISOString() }],
    creada: ahora.toISOString(),
    op,
  }
  return { ok: true, state: { ...s, contador, citas: [...s.citas, c] }, result: c }
}

export const buscar = (s: EstadoTaller, cod: string, matricula: string) =>
  s.citas.find(c => c.codigo === cod.trim().toUpperCase() && c.matricula === normalizarMatricula(matricula))

function reemplazar(s: EstadoTaller, c: Cita): EstadoTaller {
  return { ...s, citas: s.citas.map(x => (x.codigo === c.codigo ? c : x)) }
}

export function cancelar(s: EstadoTaller, cod: string, matricula: string, ahora: Date): Resultado<EstadoTaller, Cita> {
  const c = buscar(s, cod, matricula)
  if (!c) return { ok: false, error: 'No encontramos una cita con ese código y matrícula.' }
  if (c.estado === 'cancelada') return { ok: false, error: 'Esa cita ya estaba cancelada.' }
  if (c.estado !== 'confirmada') return { ok: false, error: 'Tu coche ya está en el taller. Llámanos para cualquier cambio.' }
  const n: Cita = { ...c, estado: 'cancelada', historial: [...c.historial, { estado: 'cancelada', en: ahora.toISOString() }] }
  return { ok: true, state: reemplazar(s, n), result: n }
}

/** Panel del taller: pasa la cita al siguiente estado. Rechaza si alguien la movió antes (estado esperado distinto). */
export function avanzar(s: EstadoTaller, cod: string, desde: EstadoCita, ahora: Date): Resultado<EstadoTaller, Cita> {
  const c = s.citas.find(x => x.codigo === cod)
  if (!c) return { ok: false, error: 'Esa cita ya no existe.' }
  if (c.estado !== desde) return { ok: false, error: `La cita ${cod} ya estaba en «${NOMBRE_ESTADO[c.estado]}». Actualizamos la lista.` }
  const i = PASOS.indexOf(c.estado)
  if (i < 0 || i === PASOS.length - 1) return { ok: false, error: 'Esa cita no se puede avanzar más.' }
  const estado = PASOS[i + 1]
  const n: Cita = { ...c, estado, historial: [...c.historial, { estado, en: ahora.toISOString() }] }
  return { ok: true, state: reemplazar(s, n), result: n }
}

const EJEMPLOS: [string[], string, string, string][] = [
  [['aceite'], '4821 KLM', 'Seat León', 'Lucía Prueba'],
  [['preitv', 'diagnosis'], '1093 JHB', 'Renault Clio', 'Andrés Ejemplo'],
  [['frenos'], '7710 MZX', 'Toyota Corolla', 'Marta Demo'],
  [['neumaticos'], '3302 LCS', 'Peugeot 208', 'Jorge Ficticio'],
  [['aire', 'aceite'], '5561 NBD', 'Kia Sportage', 'Elena Muestra'],
  [['diagnosis'], '9040 HTV', 'Ford Focus', 'Pablo Prueba'],
]

export function datosEjemplo(ahora: Date): EstadoTaller {
  let s = vacio()
  let n = 0
  // Las citas de ejemplo se crean "a primera hora" para que hoy también tenga coches en marcha
  const madrugada = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  const abiertos = dias(ahora).filter(d => !d.cerrado).slice(0, 4)
  for (const d of abiertos) {
    for (const hora of ['09:00', '09:30', '11:00', '16:00']) {
      const [servicios, matricula, coche, nombre] = EJEMPLOS[n % EJEMPLOS.length]
      const r = crearCita(s, { fecha: d.fecha, hora, servicios, matricula, coche, nombre, telefono: `600 000 ${String(200 + n).padStart(3, '0')}`, espera: n % 2 === 0 }, madrugada, 'ejemplo-' + n)
      if (r.ok) s = r.state
      n++
    }
  }
  // Algunos coches de hoy ya en marcha, para ver el seguimiento
  const hoy = s.citas.filter(c => c.fecha === abiertos[0]?.fecha)
  hoy.slice(0, 3).forEach((c, i) => {
    for (let k = 0; k <= i; k++) {
      const r = avanzar(s, c.codigo, PASOS[k], ahora)
      if (r.ok) s = r.state
    }
  })
  return s
}
