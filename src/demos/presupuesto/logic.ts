import { codigo, soloDigitos, type Resultado } from '../../lib/store'

// Precios de ejemplo, en céntimos para no arrastrar decimales.
export const TARIFAS = {
  version: '2026-12',
  negocio: 'Pinturas Alba',
  trabajos: [
    { id: 'paredes', nombre: 'Paredes interiores', precioM2: 900 },
    { id: 'techos', nombre: 'Techos', precioM2: 1100 },
    { id: 'gotele', nombre: 'Quitar gotelé y pintar', precioM2: 1800 },
    { id: 'fachada', nombre: 'Fachada', precioM2: 2200 },
  ],
  estados: [
    { id: 'bueno', nombre: 'Buen estado', detalle: 'Solo hay que pintar', recargo: 0 },
    { id: 'regular', nombre: 'Algún desperfecto', detalle: 'Grietas o manchas que tapar', recargo: 15 },
    { id: 'malo', nombre: 'Muy deteriorado', detalle: 'Hay que sanear y lijar', recargo: 35 },
  ],
  recargoCambioColor: 10, // %
  descuentoPinturaCliente: 300, // céntimos por m²
  minimo: 18000,
  iva: 21,
  superficieMin: 5,
  superficieMax: 1000,
}

export type Entrada = { trabajoId: string; superficie: string; estadoId: string; cambioColor: boolean; pinturaCliente: boolean }

export type Calculo = {
  superficie: number
  unidad: 'm2'
  trabajo: string
  precioBaseM2: number
  precioFinalM2: number
  subtotal: number
  minimo: number
  aplicaMinimo: boolean
  base: number
  iva: number
  total: number
  lineas: { texto: string; valor: string }[]
  versionTarifas: string
}

export function leerSuperficie(v: string): { valor?: number; error?: string } {
  const t = v.trim().replace(',', '.')
  if (!t) return { error: 'Indica los metros cuadrados.' }
  if (!/^\d+$/.test(t)) return { error: /^\d+\.\d+$/.test(t) ? 'Redondea a metros enteros.' : 'Escribe solo números.' }
  const n = Number(t)
  if (n < TARIFAS.superficieMin) return { error: `Mínimo ${TARIFAS.superficieMin} m².` }
  if (n > TARIFAS.superficieMax) return { error: `Para más de ${TARIFAS.superficieMax} m², pide visita.` }
  return { valor: n }
}

export function calcular(e: Entrada): Calculo | null {
  const trabajo = TARIFAS.trabajos.find(t => t.id === e.trabajoId)
  const estado = TARIFAS.estados.find(s => s.id === e.estadoId)
  const sup = leerSuperficie(e.superficie).valor
  if (!trabajo || !estado || sup === undefined) return null

  const lineas: Calculo['lineas'] = [{ texto: `${trabajo.nombre}`, valor: `${(trabajo.precioM2 / 100).toFixed(2).replace('.', ',')} €/m²` }]
  let precio = trabajo.precioM2
  if (estado.recargo) {
    precio = Math.round((precio * (100 + estado.recargo)) / 100)
    lineas.push({ texto: `${estado.nombre}`, valor: `+${estado.recargo} %` })
  }
  if (e.cambioColor) {
    precio = Math.round((precio * (100 + TARIFAS.recargoCambioColor)) / 100)
    lineas.push({ texto: 'Cambio de color', valor: `+${TARIFAS.recargoCambioColor} %` })
  }
  if (e.pinturaCliente) {
    precio = Math.max(0, precio - TARIFAS.descuentoPinturaCliente)
    lineas.push({ texto: 'Pintura la pones tú', valor: `−${(TARIFAS.descuentoPinturaCliente / 100).toFixed(2).replace('.', ',')} €/m²` })
  }
  const subtotal = precio * sup
  const aplicaMinimo = subtotal < TARIFAS.minimo
  const base = Math.max(subtotal, TARIFAS.minimo)
  const iva = Math.round((base * TARIFAS.iva) / 100)
  return {
    superficie: sup,
    unidad: 'm2',
    trabajo: trabajo.nombre,
    precioBaseM2: trabajo.precioM2,
    precioFinalM2: precio,
    subtotal,
    minimo: TARIFAS.minimo,
    aplicaMinimo,
    base,
    iva,
    total: base + iva,
    lineas,
    versionTarifas: TARIFAS.version,
  }
}

export type Contacto = { nombre: string; telefono: string; email: string; cp: string }
export type ErroresContacto = Partial<Record<keyof Contacto, string>>

export function validarContacto(c: Contacto): ErroresContacto {
  const e: ErroresContacto = {}
  if (!c.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (c.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(c.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) e.email = 'Revisa el email.'
  if (!/^\d{5}$/.test(c.cp.trim())) e.cp = 'El código postal tiene 5 cifras.'
  return e
}

export type Solicitud = {
  codigo: string
  creada: string
  entrada: Entrada
  contacto: Contacto
  instantanea: Calculo
  estado: 'nueva' | 'contactada' | 'aceptada' | 'descartada'
  op: string
}
export type EstadoSolicitudes = { version: 1; contador: number; solicitudes: Solicitud[] }
export const vacio = (): EstadoSolicitudes => ({ version: 1, contador: 0, solicitudes: [] })
export const esEstado = (x: unknown): x is EstadoSolicitudes =>
  !!x && typeof x === 'object' && (x as EstadoSolicitudes).version === 1 && Array.isArray((x as EstadoSolicitudes).solicitudes)

/** Vuelve a calcular con las tarifas vigentes y guarda el resultado como instantánea. */
export function crearSolicitud(s: EstadoSolicitudes, entrada: Entrada, contacto: Contacto, ahora: Date, op: string): Resultado<EstadoSolicitudes, Solicitud> {
  const previa = s.solicitudes.find(x => x.op === op)
  if (previa) return { ok: true, state: s, result: previa }
  const calc = calcular(entrada)
  if (!calc) return { ok: false, error: 'Revisa los datos del trabajo.' }
  const ec = Object.values(validarContacto(contacto))[0]
  if (ec) return { ok: false, error: ec }
  const contador = s.contador + 1
  const sol: Solicitud = {
    codigo: codigo('PA', contador),
    creada: ahora.toISOString(),
    entrada: { ...entrada },
    contacto: { nombre: contacto.nombre.trim(), telefono: contacto.telefono.trim(), email: contacto.email.trim(), cp: contacto.cp.trim() },
    instantanea: calc,
    estado: 'nueva',
    op,
  }
  return { ok: true, state: { ...s, contador, solicitudes: [sol, ...s.solicitudes] }, result: sol }
}

export function cambiarEstado(s: EstadoSolicitudes, cod: string, estado: Solicitud['estado']): Resultado<EstadoSolicitudes, Solicitud> {
  const sol = s.solicitudes.find(x => x.codigo === cod)
  if (!sol) return { ok: false, error: 'No existe esa solicitud.' }
  const nueva = { ...sol, estado }
  return { ok: true, state: { ...s, solicitudes: s.solicitudes.map(x => (x.codigo === cod ? nueva : x)) }, result: nueva }
}

export function datosEjemplo(ahora: Date): EstadoSolicitudes {
  const ejemplos: [Entrada, string, Solicitud['estado']][] = [
    [{ trabajoId: 'paredes', superficie: '85', estadoId: 'bueno', cambioColor: false, pinturaCliente: false }, 'Laura Ejemplo', 'nueva'],
    [{ trabajoId: 'gotele', superficie: '60', estadoId: 'regular', cambioColor: true, pinturaCliente: false }, 'Iván Prueba', 'nueva'],
    [{ trabajoId: 'techos', superficie: '12', estadoId: 'bueno', cambioColor: false, pinturaCliente: true }, 'Rocío Demo', 'contactada'],
    [{ trabajoId: 'fachada', superficie: '140', estadoId: 'malo', cambioColor: false, pinturaCliente: false }, 'Comunidad Calle Ficticia 3', 'aceptada'],
  ]
  let s = vacio()
  ejemplos.forEach(([entrada, nombre, estado], i) => {
    const creada = new Date(ahora.getTime() - (ejemplos.length - i) * 86400000)
    const r = crearSolicitud(s, entrada, { nombre, telefono: `600 000 2${String(i).padStart(2, '0')}`, email: '', cp: '28001' }, creada, 'ejemplo-' + i)
    if (r.ok) s = cambiarEstadoSeguro(r.state, r.result.codigo, estado)
  })
  return s
}
const cambiarEstadoSeguro = (s: EstadoSolicitudes, cod: string, e: Solicitud['estado']) => {
  const r = cambiarEstado(s, cod, e)
  return r.ok ? r.state : s
}
