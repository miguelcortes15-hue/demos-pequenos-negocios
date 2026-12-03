import { codigo, soloDigitos, type Resultado } from '../../lib/store'

export const TALLER = {
  negocio: 'Taller Barro',
  grupos: [
    { id: 'iniciacion', nombre: 'Iniciación', horario: 'Lunes 18:00–20:00', cupo: 6 },
    { id: 'torno', nombre: 'Torno', horario: 'Miércoles 10:00–12:00', cupo: 6 },
    { id: 'modelado', nombre: 'Modelado a mano', horario: 'Sábados 11:00–13:00', cupo: 6 },
    { id: 'esmaltes', nombre: 'Esmaltes', horario: 'Jueves 19:00–21:00', cupo: 4 },
  ],
}

export type EstadoInscripcion = 'en_espera' | 'plaza_ofrecida' | 'inscrita' | 'cancelada'

export const NOMBRE_ESTADO: Record<EstadoInscripcion, string> = {
  en_espera: 'En espera',
  plaza_ofrecida: 'Plaza ofrecida',
  inscrita: 'Inscrita',
  cancelada: 'Cancelada',
}

/** Transiciones permitidas. Cualquier otra se rechaza. */
export const TRANSICIONES: Record<EstadoInscripcion, EstadoInscripcion[]> = {
  en_espera: ['plaza_ofrecida', 'cancelada'],
  plaza_ofrecida: ['inscrita', 'en_espera', 'cancelada'],
  inscrita: [],
  cancelada: [],
}

export type Inscripcion = {
  codigo: string
  grupoId: string
  nombre: string
  telefono: string
  ingresoFila: string
  seq: number
  estado: EstadoInscripcion
  version: number
  op?: string
}
export type EstadoEspera = { version: 1; contador: number; seq: number; inscripciones: Inscripcion[] }
export const vacio = (): EstadoEspera => ({ version: 1, contador: 0, seq: 0, inscripciones: [] })
export const esEstado = (x: unknown): x is EstadoEspera =>
  !!x && typeof x === 'object' && (x as EstadoEspera).version === 1 && Array.isArray((x as EstadoEspera).inscripciones)

export const ocupaPlaza = (i: Inscripcion) => i.estado === 'en_espera' || i.estado === 'plaza_ofrecida'
export const grupo = (id: string) => TALLER.grupos.find(g => g.id === id)

/** Fila de un grupo por orden de llegada a ESE grupo. */
export const fila = (s: EstadoEspera, grupoId: string) =>
  s.inscripciones
    .filter(i => i.grupoId === grupoId && ocupaPlaza(i))
    .sort((a, b) => a.ingresoFila.localeCompare(b.ingresoFila) || a.seq - b.seq)

export const ocupadas = (s: EstadoEspera, grupoId: string) => fila(s, grupoId).length
export const libres = (s: EstadoEspera, grupoId: string) => (grupo(grupoId)?.cupo ?? 0) - ocupadas(s, grupoId)

export function posicion(s: EstadoEspera, cod: string) {
  const i = s.inscripciones.find(x => x.codigo === cod)
  if (!i || !ocupaPlaza(i)) return null
  return fila(s, i.grupoId).findIndex(x => x.codigo === cod) + 1
}

export type Borrador = { grupoId: string; nombre: string; telefono: string }
export type Errores = Partial<Record<keyof Borrador, string>>

export function validar(s: EstadoEspera, b: Borrador): Errores {
  const e: Errores = {}
  if (!grupo(b.grupoId)) e.grupoId = 'Elige un grupo.'
  else if (libres(s, b.grupoId) <= 0) e.grupoId = 'La lista de este grupo está completa.'
  if (!b.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (b.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(b.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  else if (s.inscripciones.some(i => i.grupoId === b.grupoId && ocupaPlaza(i) && soloDigitos(i.telefono) === soloDigitos(b.telefono)))
    e.telefono = 'Ese teléfono ya está en la lista de este grupo.'
  return e
}

export function inscribir(s: EstadoEspera, b: Borrador, ahora: Date, op: string): Resultado<EstadoEspera, Inscripcion> {
  const previa = s.inscripciones.find(i => i.op === op)
  if (previa) return { ok: true, state: s, result: previa }
  const e = Object.values(validar(s, b))[0]
  if (e) return { ok: false, error: e }
  const contador = s.contador + 1
  const seq = s.seq + 1
  const nueva: Inscripcion = {
    codigo: codigo('TB', contador),
    grupoId: b.grupoId,
    nombre: b.nombre.trim(),
    telefono: b.telefono.trim(),
    ingresoFila: ahora.toISOString(),
    seq,
    estado: 'en_espera',
    version: 1,
    op,
  }
  return { ok: true, state: { ...s, contador, seq, inscripciones: [...s.inscripciones, nueva] }, result: nueva }
}

export const buscar = (s: EstadoEspera, cod: string, tel: string) =>
  s.inscripciones.find(i => i.codigo === cod.trim().toUpperCase() && soloDigitos(i.telefono) === soloDigitos(tel))

/**
 * Cambio de grupo como una sola operación: revalida que la inscripción siga ocupando
 * su plaza, que nadie la haya modificado desde que se revisó (versión) y que el grupo
 * nuevo tenga hueco. Si algo falla, devuelve error y el estado queda como estaba.
 */
export function cambiarGrupo(
  s: EstadoEspera,
  cod: string,
  tel: string,
  nuevoGrupoId: string,
  versionRevisada: number,
  ahora: Date,
): Resultado<EstadoEspera, Inscripcion> {
  const i = buscar(s, cod, tel)
  if (!i) return { ok: false, error: 'No encontramos tu inscripción.' }
  if (!ocupaPlaza(i)) return { ok: false, error: 'Tu inscripción ya no está en la lista.' }
  if (i.version !== versionRevisada) return { ok: false, error: 'Tu inscripción cambió mientras revisabas. Vuelve a cargarla.' }
  const destino = grupo(nuevoGrupoId)
  if (!destino) return { ok: false, error: 'Ese grupo no existe.' }
  if (nuevoGrupoId === i.grupoId) return { ok: false, error: 'Ya estás en ese grupo.' }
  if (libres(s, nuevoGrupoId) <= 0)
    return { ok: false, error: `${destino.nombre} se llenó mientras revisabas. Sigues en tu lugar de ${grupo(i.grupoId)?.nombre}.` }
  const seq = s.seq + 1
  const movida: Inscripcion = { ...i, grupoId: nuevoGrupoId, ingresoFila: ahora.toISOString(), seq, estado: 'en_espera', version: i.version + 1 }
  return { ok: true, state: { ...s, seq, inscripciones: s.inscripciones.map(x => (x.codigo === i.codigo ? movida : x)) }, result: movida }
}

export function transicionar(s: EstadoEspera, cod: string, destino: EstadoInscripcion): Resultado<EstadoEspera, Inscripcion> {
  const i = s.inscripciones.find(x => x.codigo === cod)
  if (!i) return { ok: false, error: 'No existe esa inscripción.' }
  if (!TRANSICIONES[i.estado].includes(destino))
    return { ok: false, error: `No se puede pasar de «${NOMBRE_ESTADO[i.estado]}» a «${NOMBRE_ESTADO[destino]}».` }
  const nueva = { ...i, estado: destino, version: i.version + 1 }
  return { ok: true, state: { ...s, inscripciones: s.inscripciones.map(x => (x.codigo === cod ? nueva : x)) }, result: nueva }
}

const NOMBRES = ['Nuria Ejemplo', 'Tomás Prueba', 'Irene Demo', 'Álvaro Ficticio', 'Carmen Muestra', 'Raúl Ejemplo', 'Paula Demo', 'Hugo Prueba', 'Alba Ejemplo', 'Óscar Demo', 'Clara Prueba', 'Mario Ejemplo', 'Eva Demo', 'Luis Prueba']

export function datosEjemplo(ahora: Date): EstadoEspera {
  const reparto = ['torno', 'torno', 'iniciacion', 'torno', 'modelado', 'esmaltes', 'torno', 'esmaltes', 'iniciacion', 'torno', 'esmaltes', 'esmaltes', 'modelado', 'iniciacion']
  let s = vacio()
  reparto.forEach((g, n) => {
    const t = new Date(ahora.getTime() - (reparto.length - n) * 3600000 * 9)
    const r = inscribir(s, { grupoId: g, nombre: NOMBRES[n], telefono: `600 000 3${String(n).padStart(2, '0')}` }, t, 'ejemplo-' + n)
    if (r.ok) s = r.state
  })
  const ofrecer = fila(s, 'torno')[0]
  if (ofrecer) {
    const r = transicionar(s, ofrecer.codigo, 'plaza_ofrecida')
    if (r.ok) s = r.state
  }
  return s
}
