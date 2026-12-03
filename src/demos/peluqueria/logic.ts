import { aHora, aMinutos, codigo, minutosAhoraSiHoy, proximosDias, soloDigitos, type Resultado } from '../../lib/store'

export const CONFIG = {
  negocio: 'Estudio Nácar',
  diasVista: 14,
  diasCerrado: [0, 1], // domingo y lunes
  turnos: [
    { inicio: '10:00', fin: '14:00' },
    { inicio: '16:00', fin: '20:00' },
  ],
  paso: 15,
}

export type Servicio = { id: string; nombre: string; minutos: number; precio: number }
/** Precios en céntimos, IVA incluido. */
export const SERVICIOS: Servicio[] = [
  { id: 'corte', nombre: 'Corte y peinado', minutos: 45, precio: 2800 },
  { id: 'caballero', nombre: 'Corte caballero', minutos: 30, precio: 1600 },
  { id: 'barba', nombre: 'Arreglo de barba', minutos: 15, precio: 1000 },
  { id: 'peinar', nombre: 'Lavar y peinar', minutos: 30, precio: 2000 },
  { id: 'raiz', nombre: 'Color de raíz', minutos: 60, precio: 4500 },
  { id: 'mechas', nombre: 'Mechas balayage', minutos: 120, precio: 8500 },
  { id: 'hidratacion', nombre: 'Tratamiento hidratante', minutos: 30, precio: 2500 },
]

export type Profesional = { id: string; nombre: string; papel: string; hace: string[] }
export const PROFESIONALES: Profesional[] = [
  { id: 'laura', nombre: 'Laura', papel: 'Color y mechas', hace: ['corte', 'peinar', 'raiz', 'mechas', 'hidratacion'] },
  { id: 'ivan', nombre: 'Iván', papel: 'Barbería', hace: ['corte', 'caballero', 'barba', 'peinar'] },
  { id: 'noa', nombre: 'Noa', papel: 'Corte y peinado', hace: ['corte', 'caballero', 'peinar', 'raiz', 'hidratacion'] },
]
export const CUALQUIERA = 'cualquiera'

export type Cita = {
  codigo: string
  fecha: string
  hora: string
  servicios: string[]
  minutos: number
  precio: number
  profesionalId: string
  elegidoPorCliente: boolean
  nombre: string
  telefono: string
  estado: 'confirmada' | 'cancelada'
  creada: string
  op?: string
}
export type EstadoPelu = { version: 1; contador: number; citas: Cita[] }
export type Borrador = { fecha: string; hora: string; servicios: string[]; profesionalId: string; nombre: string; telefono: string }
export type Errores = Partial<Record<keyof Borrador, string>>

export const vacio = (): EstadoPelu => ({ version: 1, contador: 0, citas: [] })
export const esEstado = (x: unknown): x is EstadoPelu =>
  !!x && typeof x === 'object' && (x as EstadoPelu).version === 1 && Array.isArray((x as EstadoPelu).citas)

export const dias = (hoy: Date) => proximosDias(hoy, CONFIG.diasVista, CONFIG.diasCerrado)
export const elegidos = (ids: string[]) => SERVICIOS.filter(s => ids.includes(s.id))
export const duracion = (ids: string[]) => elegidos(ids).reduce((t, s) => t + s.minutos, 0)
export const precio = (ids: string[]) => elegidos(ids).reduce((t, s) => t + s.precio, 0)

/** Profesionales que saben hacer todos los servicios elegidos. */
export const capaces = (ids: string[]) => PROFESIONALES.filter(p => ids.every(id => p.hace.includes(id)))

const citasDe = (cs: Cita[], profesionalId: string, fecha: string) =>
  cs.filter(c => c.estado === 'confirmada' && c.fecha === fecha && c.profesionalId === profesionalId)

/** ¿Tiene libre el profesional el tramo [ini, ini+mins)? */
export function estaLibre(cs: Cita[], profesionalId: string, fecha: string, ini: number, mins: number) {
  return citasDe(cs, profesionalId, fecha).every(c => {
    const a = aMinutos(c.hora)
    return ini + mins <= a || a + c.minutos <= ini
  })
}

/** Quién atiende a esa hora: el elegido si está libre, o el capaz con menos citas ese día. */
export function asignar(cs: Cita[], b: Pick<Borrador, 'fecha' | 'hora' | 'servicios' | 'profesionalId'>) {
  const mins = duracion(b.servicios)
  const ini = aMinutos(b.hora)
  const opciones = capaces(b.servicios).filter(p => b.profesionalId === CUALQUIERA || p.id === b.profesionalId)
  const libres = opciones.filter(p => estaLibre(cs, p.id, b.fecha, ini, mins))
  libres.sort((x, y) => citasDe(cs, x.id, b.fecha).length - citasDe(cs, y.id, b.fecha).length)
  return libres[0]
}

/** Horas posibles del día (cada 15 min) en las que cabe la cita sin pasarse del turno. */
export function horas(cs: Cita[], b: Pick<Borrador, 'fecha' | 'servicios' | 'profesionalId'>, ahora: Date) {
  const mins = duracion(b.servicios)
  const pasado = minutosAhoraSiHoy(b.fecha, ahora)
  const out: { hora: string; libre: boolean; manana: boolean }[] = []
  CONFIG.turnos.forEach((t, i) => {
    for (let m = aMinutos(t.inicio); m + Math.max(mins, CONFIG.paso) <= aMinutos(t.fin); m += CONFIG.paso) {
      const hora = aHora(m)
      out.push({ hora, manana: i === 0, libre: m > pasado && !!asignar(cs, { ...b, hora }) })
    }
  })
  return out
}

export function validar(b: Borrador, cs: Cita[], ahora: Date): Errores {
  const e: Errores = {}
  if (b.servicios.length === 0) e.servicios = 'Elige al menos un servicio.'
  else if (capaces(b.servicios).length === 0) e.servicios = 'Nadie del equipo hace todos esos servicios en la misma cita. Pide dos citas.'
  else if (b.profesionalId !== CUALQUIERA && !capaces(b.servicios).some(p => p.id === b.profesionalId))
    e.profesionalId = 'Esa persona no hace alguno de los servicios elegidos.'

  const dia = dias(ahora).find(d => d.fecha === b.fecha)
  if (!b.fecha) e.fecha = 'Elige un día.'
  else if (!dia) e.fecha = `Solo damos cita para los próximos ${CONFIG.diasVista} días.`
  else if (dia.cerrado) e.fecha = 'Domingos y lunes cerramos.'

  if (!b.hora) e.hora = 'Elige una hora.'
  else if (!e.servicios && !e.profesionalId && !e.fecha) {
    const h = horas(cs, b, ahora).find(x => x.hora === b.hora)
    if (!h) e.hora = 'A esa hora no da tiempo antes del cierre.'
    else if (!h.libre) e.hora = 'Esa hora ya no está libre.'
  }
  if (!b.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (b.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(b.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  return e
}

export function crearCita(s: EstadoPelu, b: Borrador, ahora: Date, op: string): Resultado<EstadoPelu, Cita> {
  const previa = s.citas.find(c => c.op === op)
  if (previa) return { ok: true, state: s, result: previa }
  const primero = Object.values(validar(b, s.citas, ahora))[0]
  if (primero) return { ok: false, error: primero }
  const quien = asignar(s.citas, b)
  if (!quien) return { ok: false, error: 'Esa hora ya no está libre.' }
  const contador = s.contador + 1
  const c: Cita = {
    fecha: b.fecha,
    hora: b.hora,
    servicios: elegidos(b.servicios).map(x => x.id),
    minutos: duracion(b.servicios),
    precio: precio(b.servicios),
    profesionalId: quien.id,
    elegidoPorCliente: b.profesionalId !== CUALQUIERA,
    nombre: b.nombre.trim(),
    telefono: b.telefono,
    codigo: codigo('NAC', contador),
    estado: 'confirmada',
    creada: ahora.toISOString(),
    op,
  }
  return { ok: true, state: { ...s, contador, citas: [...s.citas, c] }, result: c }
}

export const buscar = (s: EstadoPelu, cod: string, tel: string) =>
  s.citas.find(c => c.codigo === cod.trim().toUpperCase() && soloDigitos(c.telefono) === soloDigitos(tel))

export function cancelar(s: EstadoPelu, cod: string, tel: string): Resultado<EstadoPelu, Cita> {
  const c = buscar(s, cod, tel)
  if (!c) return { ok: false, error: 'No encontramos una cita con ese código y teléfono.' }
  if (c.estado === 'cancelada') return { ok: false, error: 'Esa cita ya estaba cancelada.' }
  const n: Cita = { ...c, estado: 'cancelada' }
  return { ok: true, state: { ...s, citas: s.citas.map(x => (x.codigo === c.codigo ? n : x)) }, result: n }
}

export const nombreDe = (id: string) => PROFESIONALES.find(p => p.id === id)?.nombre ?? '—'

const EJEMPLOS: [string[], string, string][] = [
  [['corte'], 'noa', 'Lucía Prueba'],
  [['caballero', 'barba'], 'ivan', 'Andrés Ejemplo'],
  [['mechas'], 'laura', 'Marta Demo'],
  [['raiz', 'peinar'], CUALQUIERA, 'Elena Muestra'],
  [['caballero'], CUALQUIERA, 'Jorge Ficticio'],
  [['hidratacion', 'peinar'], 'noa', 'Sara Ejemplo'],
  [['barba'], 'ivan', 'Diego Demo'],
  [['corte'], 'laura', 'Clara Prueba'],
]

export function datosEjemplo(ahora: Date): EstadoPelu {
  let s = vacio()
  let n = 0
  const madrugada = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  for (const d of dias(ahora).filter(x => !x.cerrado).slice(0, 4)) {
    for (const hora of ['10:00', '11:00', '12:30', '16:30', '18:00']) {
      const [servicios, profesionalId, nombre] = EJEMPLOS[n % EJEMPLOS.length]
      const r = crearCita(s, { fecha: d.fecha, hora, servicios, profesionalId, nombre, telefono: `600 000 ${String(300 + n).padStart(3, '0')}` }, madrugada, 'ejemplo-' + n)
      if (r.ok) s = r.state
      n++
    }
  }
  return s
}
