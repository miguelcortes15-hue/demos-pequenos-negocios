import { aHora, aMinutos, codigo, euros, minutosAhoraSiHoy, proximosDias, soloDigitos, type Resultado } from '../../lib/store'

export const CONFIG = {
  negocio: 'Sushi Kaze',
  diasVista: 3,
  diasCerrado: [1], // lunes
  turnos: [
    { inicio: '13:00', fin: '16:00' },
    { inicio: '20:00', fin: '23:00' },
  ],
  paso: 15,
  pedidosPorFranja: 4,
  margenMinutos: 30,
  maxUnidades: 20,
}

export const ALERGENOS = {
  gluten: 'Gluten',
  crustaceos: 'Crustáceos',
  huevo: 'Huevo',
  pescado: 'Pescado',
  soja: 'Soja',
  lacteos: 'Lácteos',
  sesamo: 'Sésamo',
  moluscos: 'Moluscos',
} as const
export type Alergeno = keyof typeof ALERGENOS

export type Plato = {
  id: string
  cat: string
  nombre: string
  desc: string
  piezas?: number
  precio: number
  alergenos: Alergeno[]
  veg?: boolean
  picante?: boolean
  nuevo?: boolean
}

export const CATEGORIAS = ['Entrantes', 'Nigiris', 'Makis', 'Uramakis', 'Combinados', 'Bebidas']

/** Precios en céntimos, IVA incluido. */
export const CARTA: Plato[] = [
  { id: 'edamame', cat: 'Entrantes', nombre: 'Edamame', desc: 'Vainas de soja al vapor con sal en escamas', precio: 450, alergenos: ['soja'], veg: true },
  { id: 'gyozas', cat: 'Entrantes', nombre: 'Gyozas de pollo', desc: 'A la plancha, con salsa ponzu', piezas: 5, precio: 750, alergenos: ['gluten', 'soja', 'sesamo'] },
  { id: 'wakame', cat: 'Entrantes', nombre: 'Ensalada wakame', desc: 'Alga wakame con sésamo tostado', precio: 550, alergenos: ['soja', 'sesamo'], veg: true },
  { id: 'tempura', cat: 'Entrantes', nombre: 'Tempura de langostinos', desc: 'Con salsa tentsuyu', piezas: 4, precio: 950, alergenos: ['gluten', 'crustaceos', 'huevo', 'soja'] },
  { id: 'n-salmon', cat: 'Nigiris', nombre: 'Nigiri de salmón', desc: 'Salmón noruego sobre arroz', piezas: 2, precio: 480, alergenos: ['pescado', 'soja'] },
  { id: 'n-atun', cat: 'Nigiris', nombre: 'Nigiri de atún', desc: 'Atún rojo de almadraba', piezas: 2, precio: 590, alergenos: ['pescado', 'soja'] },
  { id: 'n-anguila', cat: 'Nigiris', nombre: 'Nigiri de anguila', desc: 'Anguila glaseada con salsa kabayaki', piezas: 2, precio: 620, alergenos: ['pescado', 'soja', 'gluten', 'sesamo'], nuevo: true },
  { id: 'n-aguacate', cat: 'Nigiris', nombre: 'Nigiri de aguacate', desc: 'Aguacate con lima y sal', piezas: 2, precio: 380, alergenos: ['soja'], veg: true },
  { id: 'm-salmon', cat: 'Makis', nombre: 'Maki de salmón', desc: 'Salmón y alga nori', piezas: 6, precio: 550, alergenos: ['pescado', 'soja'] },
  { id: 'm-pepino', cat: 'Makis', nombre: 'Maki de pepino', desc: 'Pepino y sésamo', piezas: 6, precio: 420, alergenos: ['sesamo', 'soja'], veg: true },
  { id: 'm-atun-picante', cat: 'Makis', nombre: 'Maki de atún picante', desc: 'Atún, mayonesa de sriracha y cebollino', piezas: 6, precio: 680, alergenos: ['pescado', 'huevo', 'soja'], picante: true },
  { id: 'u-california', cat: 'Uramakis', nombre: 'California roll', desc: 'Surimi, aguacate, pepino y huevas', piezas: 8, precio: 890, alergenos: ['pescado', 'crustaceos', 'huevo', 'soja', 'sesamo'] },
  { id: 'u-ebi', cat: 'Uramakis', nombre: 'Ebi tempura roll', desc: 'Langostino en tempura y salsa teriyaki', piezas: 8, precio: 1050, alergenos: ['gluten', 'crustaceos', 'huevo', 'soja', 'sesamo'] },
  { id: 'u-veggie', cat: 'Uramakis', nombre: 'Veggie roll', desc: 'Mango, aguacate, pepino y queso crema', piezas: 8, precio: 820, alergenos: ['lacteos', 'soja', 'sesamo'], veg: true },
  { id: 'u-dragon', cat: 'Uramakis', nombre: 'Dragon roll picante', desc: 'Anguila, aguacate y salsa picante', piezas: 8, precio: 1190, alergenos: ['pescado', 'soja', 'gluten', 'sesamo', 'huevo'], picante: true, nuevo: true },
  { id: 'c-kaze', cat: 'Combinados', nombre: 'Combinado Kaze', desc: '6 nigiris, 6 makis y 8 uramakis variados', piezas: 20, precio: 2290, alergenos: ['pescado', 'crustaceos', 'huevo', 'soja', 'sesamo'] },
  { id: 'c-veggie', cat: 'Combinados', nombre: 'Combinado vegetal', desc: 'Selección sin pescado ni marisco', piezas: 16, precio: 1690, alergenos: ['soja', 'sesamo', 'lacteos'], veg: true },
  { id: 'b-te', cat: 'Bebidas', nombre: 'Té verde frío', desc: 'Sin azúcar, 33 cl', precio: 290, alergenos: [], veg: true },
  { id: 'b-ramune', cat: 'Bebidas', nombre: 'Ramune', desc: 'Refresco japonés, 20 cl', precio: 350, alergenos: [], veg: true },
  { id: 'b-cerveza', cat: 'Bebidas', nombre: 'Cerveza Asahi', desc: '33 cl', precio: 390, alergenos: ['gluten'], veg: true },
]

export type Filtros = { sin: Alergeno[]; soloVeg: boolean; sinPicante: boolean; texto: string }
export const sinFiltros = (): Filtros => ({ sin: [], soloVeg: false, sinPicante: false, texto: '' })

const plano = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function pasaFiltros(p: Plato, f: Filtros) {
  if (f.sin.some(a => p.alergenos.includes(a))) return false
  if (f.soloVeg && !p.veg) return false
  if (f.sinPicante && p.picante) return false
  const q = plano(f.texto.trim())
  return !q || plano(p.nombre + ' ' + p.desc).includes(q)
}

export type Linea = { platoId: string; cantidad: number }
export type LineaPedido = Linea & { nombre: string; precio: number }

export const plato = (id: string) => CARTA.find(p => p.id === id)

/** Recalcula siempre desde la carta: nunca se fía de precios guardados en el carrito. */
export function lineasValidas(ls: Linea[]): LineaPedido[] {
  return ls.flatMap(l => {
    const p = plato(l.platoId)
    return p && l.cantidad > 0 ? [{ platoId: p.id, cantidad: l.cantidad, nombre: p.nombre, precio: p.precio }] : []
  })
}
export const total = (ls: Linea[]) => lineasValidas(ls).reduce((t, l) => t + l.precio * l.cantidad, 0)
export const unidades = (ls: Linea[]) => ls.reduce((t, l) => t + l.cantidad, 0)

export function cambiarCantidad(ls: Linea[], platoId: string, delta: number): Linea[] {
  const actual = ls.find(l => l.platoId === platoId)?.cantidad ?? 0
  const nueva = Math.max(0, Math.min(CONFIG.maxUnidades, actual + delta))
  const resto = ls.filter(l => l.platoId !== platoId)
  return nueva === 0 ? resto : actual === 0 ? [...ls, { platoId, cantidad: nueva }] : ls.map(l => (l.platoId === platoId ? { ...l, cantidad: nueva } : l))
}

export type EstadoPedido = 'recibido' | 'preparando' | 'listo' | 'recogido' | 'cancelado'
export const PASOS: EstadoPedido[] = ['recibido', 'preparando', 'listo', 'recogido']
export const NOMBRE_ESTADO: Record<EstadoPedido, string> = {
  recibido: 'Recibido',
  preparando: 'En cocina',
  listo: 'Listo para recoger',
  recogido: 'Recogido',
  cancelado: 'Cancelado',
}

export type Pedido = {
  codigo: string
  fecha: string
  hora: string
  lineas: LineaPedido[]
  total: number
  nombre: string
  telefono: string
  notas: string
  estado: EstadoPedido
  creada: string
  op?: string
}
export type EstadoSushi = { version: 1; contador: number; pedidos: Pedido[] }
export type Borrador = { fecha: string; hora: string; lineas: Linea[]; nombre: string; telefono: string; notas: string }
export type Errores = Partial<Record<keyof Borrador, string>>

export const vacio = (): EstadoSushi => ({ version: 1, contador: 0, pedidos: [] })
export const esEstado = (x: unknown): x is EstadoSushi =>
  !!x && typeof x === 'object' && (x as EstadoSushi).version === 1 && Array.isArray((x as EstadoSushi).pedidos)

export const dias = (hoy: Date) => proximosDias(hoy, CONFIG.diasVista, CONFIG.diasCerrado)

export const pedidosEnFranja = (ps: Pedido[], fecha: string, hora: string) =>
  ps.filter(p => p.fecha === fecha && p.hora === hora && p.estado !== 'cancelado').length

/** Horas de recogida: cada 15 min, con margen de cocina y un máximo de pedidos por franja. */
export function horasRecogida(ps: Pedido[], fecha: string, ahora: Date) {
  const limite = minutosAhoraSiHoy(fecha, ahora) + CONFIG.margenMinutos
  const out: { hora: string; libre: boolean; quedan: number }[] = []
  for (const t of CONFIG.turnos)
    for (let m = aMinutos(t.inicio); m <= aMinutos(t.fin) - CONFIG.paso; m += CONFIG.paso) {
      const hora = aHora(m)
      const quedan = CONFIG.pedidosPorFranja - pedidosEnFranja(ps, fecha, hora)
      out.push({ hora, quedan, libre: m >= limite && quedan > 0 })
    }
  return out
}

export function validar(b: Borrador, ps: Pedido[], ahora: Date): Errores {
  const e: Errores = {}
  const ls = lineasValidas(b.lineas)
  if (ls.length === 0) e.lineas = 'Añade algo de la carta a tu pedido.'
  else if (unidades(b.lineas) > 40) e.lineas = 'Para pedidos tan grandes, llámanos y lo preparamos con tiempo.'

  const dia = dias(ahora).find(d => d.fecha === b.fecha)
  if (!b.fecha) e.fecha = 'Elige el día de recogida.'
  else if (!dia) e.fecha = 'Solo aceptamos pedidos para hoy y los dos próximos días.'
  else if (dia.cerrado) e.fecha = 'Los lunes cerramos.'

  if (!b.hora) e.hora = 'Elige la hora de recogida.'
  else if (b.fecha && !e.fecha) {
    const h = horasRecogida(ps, b.fecha, ahora).find(x => x.hora === b.hora)
    if (!h) e.hora = 'A esa hora no estamos abiertos.'
    else if (h.quedan <= 0) e.hora = 'Esa franja ya está completa. Elige otra hora.'
    else if (!h.libre) e.hora = `Necesitamos al menos ${CONFIG.margenMinutos} minutos para prepararlo.`
  }
  if (!b.nombre.trim()) e.nombre = 'Escribe tu nombre.'
  else if (b.nombre.trim().length > 60) e.nombre = 'Máximo 60 caracteres.'
  if (soloDigitos(b.telefono).length < 9) e.telefono = 'Escribe un teléfono de al menos 9 cifras.'
  if (b.notas.length > 200) e.notas = 'Máximo 200 caracteres.'
  return e
}

export function crearPedido(s: EstadoSushi, b: Borrador, ahora: Date, op: string): Resultado<EstadoSushi, Pedido> {
  const previo = s.pedidos.find(p => p.op === op)
  if (previo) return { ok: true, state: s, result: previo }
  const primero = Object.values(validar(b, s.pedidos, ahora))[0]
  if (primero) return { ok: false, error: primero }
  const contador = s.contador + 1
  const lineas = lineasValidas(b.lineas)
  const p: Pedido = {
    codigo: codigo('KZ', contador),
    fecha: b.fecha,
    hora: b.hora,
    lineas,
    total: total(lineas),
    nombre: b.nombre.trim(),
    telefono: b.telefono,
    notas: b.notas.trim(),
    estado: 'recibido',
    creada: ahora.toISOString(),
    op,
  }
  return { ok: true, state: { ...s, contador, pedidos: [...s.pedidos, p] }, result: p }
}

export const buscar = (s: EstadoSushi, cod: string, tel: string) =>
  s.pedidos.find(p => p.codigo === cod.trim().toUpperCase() && soloDigitos(p.telefono) === soloDigitos(tel))

function reemplazar(s: EstadoSushi, p: Pedido): EstadoSushi {
  return { ...s, pedidos: s.pedidos.map(x => (x.codigo === p.codigo ? p : x)) }
}

export function cancelar(s: EstadoSushi, cod: string, tel: string): Resultado<EstadoSushi, Pedido> {
  const p = buscar(s, cod, tel)
  if (!p) return { ok: false, error: 'No encontramos un pedido con ese código y teléfono.' }
  if (p.estado === 'cancelado') return { ok: false, error: 'Ese pedido ya estaba cancelado.' }
  if (p.estado !== 'recibido') return { ok: false, error: 'Tu pedido ya está en cocina. Llámanos si necesitas cambiar algo.' }
  const n: Pedido = { ...p, estado: 'cancelado' }
  return { ok: true, state: reemplazar(s, n), result: n }
}

export function avanzar(s: EstadoSushi, cod: string, desde: EstadoPedido): Resultado<EstadoSushi, Pedido> {
  const p = s.pedidos.find(x => x.codigo === cod)
  if (!p) return { ok: false, error: 'Ese pedido ya no existe.' }
  if (p.estado !== desde) return { ok: false, error: `El pedido ${cod} ya estaba «${NOMBRE_ESTADO[p.estado]}». Actualizamos la lista.` }
  const i = PASOS.indexOf(p.estado)
  if (i < 0 || i === PASOS.length - 1) return { ok: false, error: 'Ese pedido no se puede avanzar más.' }
  const n: Pedido = { ...p, estado: PASOS[i + 1] }
  return { ok: true, state: reemplazar(s, n), result: n }
}

/** Texto listo para enviar por WhatsApp al restaurante. */
export function textoWhatsApp(p: Pedido, diaTexto: string) {
  const lineas = p.lineas.map(l => `• ${l.cantidad} × ${l.nombre} (${euros(l.precio * l.cantidad)})`)
  return [
    `Hola, soy ${p.nombre}. Pedido ${p.codigo} para recoger ${diaTexto} a las ${p.hora}:`,
    ...lineas,
    `Total: ${euros(p.total)}`,
    p.notas ? `Notas: ${p.notas}` : '',
  ].filter(Boolean).join('\n')
}

const EJEMPLOS: [Linea[], string][] = [
  [[{ platoId: 'c-kaze', cantidad: 1 }, { platoId: 'gyozas', cantidad: 1 }], 'Lucía Prueba'],
  [[{ platoId: 'u-california', cantidad: 2 }, { platoId: 'b-te', cantidad: 2 }], 'Andrés Ejemplo'],
  [[{ platoId: 'c-veggie', cantidad: 1 }, { platoId: 'edamame', cantidad: 1 }], 'Marta Demo'],
  [[{ platoId: 'n-salmon', cantidad: 3 }, { platoId: 'm-atun-picante', cantidad: 1 }], 'Jorge Ficticio'],
  [[{ platoId: 'u-dragon', cantidad: 1 }, { platoId: 'tempura', cantidad: 1 }, { platoId: 'b-cerveza', cantidad: 2 }], 'Elena Muestra'],
]

export function datosEjemplo(ahora: Date): EstadoSushi {
  let s = vacio()
  let n = 0
  const madrugada = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  for (const d of dias(ahora).filter(x => !x.cerrado).slice(0, 2)) {
    for (const hora of ['13:30', '14:00', '14:00', '21:00', '21:15', '21:30']) {
      const [lineas, nombre] = EJEMPLOS[n % EJEMPLOS.length]
      const r = crearPedido(s, { fecha: d.fecha, hora, lineas, nombre, telefono: `600 000 ${String(400 + n).padStart(3, '0')}`, notas: n % 3 === 0 ? 'Sin wasabi, por favor' : '' }, madrugada, 'ejemplo-' + n)
      if (r.ok) s = r.state
      n++
    }
  }
  const hoy = s.pedidos.filter(p => p.fecha === dias(ahora).find(x => !x.cerrado)?.fecha)
  hoy.slice(0, 3).forEach((p, i) => {
    for (let k = 0; k <= i; k++) {
      const r = avanzar(s, p.codigo, PASOS[k])
      if (r.ok) s = r.state
    }
  })
  return s
}
