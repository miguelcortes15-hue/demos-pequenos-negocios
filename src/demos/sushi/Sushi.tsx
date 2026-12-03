import { useMemo, useState } from 'react'
import { crearStore, diaLargo, euros, isoFecha, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, useIrAlCambiar } from '../../ui'
import {
  ALERGENOS, avanzar, buscar, cambiarCantidad, cancelar, CARTA, CATEGORIAS, CONFIG, crearPedido, datosEjemplo, dias, esEstado, horasRecogida,
  lineasValidas, NOMBRE_ESTADO, pasaFiltros, PASOS, sinFiltros, textoWhatsApp, total, unidades, vacio, validar,
  type Alergeno, type Borrador, type Errores, type EstadoSushi, type Filtros, type Pedido, type Plato,
} from './logic'

const store = crearStore('demo.sushi.v1', vacio, esEstado)
const ROJO = '#d6402b'
const TINTA = '#161412'
const titulo = { fontFamily: '"Zen Kaku Gothic New", Inter, sans-serif', fontWeight: 700 } as const
const VACIO: Borrador = { fecha: '', hora: '', lineas: [], nombre: '', telefono: '', notas: '' }

const diaCorto = (fecha: string, hoy: string) => {
  if (fecha === hoy) return 'hoy'
  const m = new Date()
  m.setDate(m.getDate() + 1)
  return fecha === isoFecha(m) ? 'mañana' : diaLargo(fecha)
}

function Icono({ cat }: { cat: string }) {
  const c = { stroke: TINTA, strokeWidth: 2, fill: 'none' } as const
  return (
    <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden>
      {cat === 'Nigiris' && <><ellipse cx="24" cy="30" rx="16" ry="8" fill="#fff" {...{ stroke: TINTA, strokeWidth: 2 }} /><path d="M8 26 q16 -14 32 0" fill={ROJO} stroke={TINTA} strokeWidth="2" /></>}
      {cat === 'Makis' && <><circle cx="24" cy="24" r="15" fill={TINTA} /><circle cx="24" cy="24" r="11" fill="#fff" /><circle cx="24" cy="24" r="5" fill={ROJO} /></>}
      {cat === 'Uramakis' && <><circle cx="24" cy="24" r="15" fill="#fff" stroke={TINTA} strokeWidth="2" /><circle cx="24" cy="24" r="8" fill={TINTA} /><circle cx="24" cy="24" r="4" fill="#f0b23c" />{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={24 + 12 * Math.cos((a * Math.PI) / 180)} cy={24 + 12 * Math.sin((a * Math.PI) / 180)} r="1.2" fill={TINTA} />)}</>}
      {cat === 'Entrantes' && <><path d="M8 22 h32 q-2 16 -16 16 q-14 0 -16 -16z" fill="#fff" stroke={TINTA} strokeWidth="2" /><path d="M16 22 q4 -8 8 0 q4 -8 8 0" {...c} stroke="#5c8a3a" /></>}
      {cat === 'Combinados' && <><rect x="6" y="16" width="36" height="18" rx="3" fill="#fff" stroke={TINTA} strokeWidth="2" /><circle cx="15" cy="25" r="5" fill={TINTA} /><circle cx="15" cy="25" r="2" fill={ROJO} /><ellipse cx="31" cy="25" rx="7" ry="4" fill={ROJO} /></>}
      {cat === 'Bebidas' && <><path d="M16 10 h16 l-2 30 h-12z" fill="#fff" stroke={TINTA} strokeWidth="2" /><path d="M17 20 h14" {...c} /><path d="M18 26 h12 l-1 13 h-10z" fill="#9cc58a" /></>}
    </svg>
  )
}

export default function Sushi() {
  const { state, setState, restaurado } = useStore(store)
  const ahora = new Date()
  const hoy = isoFecha(ahora)
  const listaDias = useMemo(() => dias(new Date()), [])
  const [filtros, setFiltros] = useState<Filtros>(sinFiltros())
  const [b, setB] = useState<Borrador>(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [paso, setPaso] = useState<'form' | 'revisar' | 'guardando' | 'hecho'>('form')
  const [op, setOp] = useState('')
  const [fallo, setFallo] = useState('')
  const [hecho, setHecho] = useState<Pedido | null>(null)
  useIrAlCambiar(paso, 'pedido')

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB(x => ({ ...x, [k]: v }))
    setErrores(e => ({ ...e, [k]: undefined }))
  }
  const cantidad = (id: string) => b.lineas.find(l => l.platoId === id)?.cantidad ?? 0
  const sumar = (id: string, d: number) => {
    setB(x => ({ ...x, lineas: cambiarCantidad(x.lineas, id, d) }))
    setErrores(e => ({ ...e, lineas: undefined }))
    if (paso === 'hecho') setPaso('form')
  }
  const visibles = CARTA.filter(p => pasaFiltros(p, filtros))
  const ocultos = CARTA.length - visibles.length
  const n = unidades(b.lineas)

  const revisar = () => {
    const e = validar(b, state.pedidos, new Date())
    setErrores(e)
    if (Object.keys(e).length === 0) {
      setOp(nuevoIdOperacion())
      setFallo('')
      setPaso('revisar')
    } else document.getElementById('s-' + Object.keys(e)[0])?.focus()
  }
  const confirmar = () => {
    setPaso('guardando')
    const res = store.operar(s => crearPedido(s, b, new Date(), op))
    if (res.ok) {
      setState(res.state)
      setHecho(res.result)
      setB(x => ({ ...VACIO, nombre: x.nombre, telefono: x.telefono }))
      setPaso('hecho')
    } else if (res.error === MENSAJE_FALLO) {
      setFallo(res.error)
      setPaso('revisar')
    } else {
      const fresco = store.cargar().state
      setState(fresco)
      setErrores(validar(b, fresco.pedidos, new Date()))
      setFallo(res.error)
      setPaso('form')
    }
  }
  const toggleAlergeno = (a: Alergeno) => setFiltros(f => ({ ...f, sin: f.sin.includes(a) ? f.sin.filter(x => x !== a) : [...f.sin, a] }))
  const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium transition ${on ? 'bg-[#161412] border-[#161412] text-white' : 'border-[#d9cfc0] bg-white hover:border-[#161412]'}`

  return (
    <div className="min-h-full bg-[#f4efe6] text-[#161412] pb-20 lg:pb-0" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar
        negocio={CONFIG.negocio}
        onEjemplo={() => { const s = datosEjemplo(new Date()); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
        onBorrar={() => { const s = vacio(); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
      />
      <header className="bg-[#161412] text-[#f4efe6] relative overflow-hidden">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full" style={{ background: ROJO }} aria-hidden />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 py-9 sm:py-12">
          <p className="text-sm tracking-[0.25em] uppercase text-[#f4efe6]/70">{CONFIG.negocio} · 風</p>
          <h1 className="text-4xl sm:text-6xl leading-[1.02] mt-2" style={titulo}>Pide para recoger</h1>
          <p className="mt-3 max-w-xl text-[#f4efe6]/75">Nuestra carta con alérgenos a la vista. Elige, dinos a qué hora pasas y te lo tenemos listo.</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6 grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start">
        <section className="min-w-0">
          <div className="rounded-2xl bg-white p-4 space-y-3 border border-[#e6dccd]">
            <input aria-label="Buscar en la carta" placeholder="Buscar: salmón, tempura, aguacate…" className={inputCls} value={filtros.texto} onChange={e => setFiltros(f => ({ ...f, texto: e.target.value }))} />
            <div className="flex flex-wrap gap-2">
              <button className={pill(filtros.soloVeg)} aria-pressed={filtros.soloVeg} onClick={() => setFiltros(f => ({ ...f, soloVeg: !f.soloVeg }))}>Vegetariano</button>
              <button className={pill(filtros.sinPicante)} aria-pressed={filtros.sinPicante} onClick={() => setFiltros(f => ({ ...f, sinPicante: !f.sinPicante }))}>Sin picante</button>
            </div>
            <div>
              <p className="text-sm text-[#6d655b] mb-1.5">Ocultar platos con:</p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(ALERGENOS) as Alergeno[]).map(a => (
                  <button key={a} className={pill(filtros.sin.includes(a))} aria-pressed={filtros.sin.includes(a)} onClick={() => toggleAlergeno(a)}>{ALERGENOS[a]}</button>
                ))}
              </div>
            </div>
            {ocultos > 0 && (
              <p className="text-sm flex flex-wrap items-center gap-2">
                <span>{ocultos} {ocultos === 1 ? 'plato oculto' : 'platos ocultos'} por tus filtros.</span>
                <button className="underline font-semibold" onClick={() => setFiltros(sinFiltros())}>Quitar filtros</button>
              </p>
            )}
          </div>

          <nav className="sticky top-0 z-10 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 bg-[#f4efe6]/95 backdrop-blur flex gap-2 overflow-x-auto" aria-label="Categorías">
            {CATEGORIAS.filter(c => visibles.some(p => p.cat === c)).map(c => (
              <a key={c} href={'#cat-' + c} onClick={e => { e.preventDefault(); document.getElementById('cat-' + c)?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}
                className="shrink-0 rounded-full bg-white border border-[#e6dccd] px-3 py-1.5 text-sm font-semibold">{c}</a>
            ))}
          </nav>

          {visibles.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-center">Ningún plato cumple esos filtros. Prueba a quitar alguno.</p>}
          {CATEGORIAS.map(cat => {
            const platos = visibles.filter(p => p.cat === cat)
            if (!platos.length) return null
            return (
              <div key={cat} id={'cat-' + cat} className="mt-5 scroll-mt-14">
                <h2 className="text-2xl" style={titulo}>{cat}</h2>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {platos.map(p => <Tarjeta key={p.id} p={p} cantidad={cantidad(p.id)} onSumar={d => sumar(p.id, d)} />)}
                </div>
              </div>
            )
          })}
          <p className="mt-6 text-xs text-[#6d655b]">Si tienes una alergia grave, avísanos en las notas del pedido: en cocina trabajamos con todos estos ingredientes.</p>
        </section>

        <section id="pedido" className="lg:sticky lg:top-4 rounded-2xl bg-white border border-[#e6dccd] p-5 min-w-0 scroll-mt-4">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && paso !== 'revisar' && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}

          {paso === 'hecho' && hecho ? (
            <Hecho p={hecho} dia={diaCorto(hecho.fecha, hoy)} onOtro={() => setPaso('form')} />
          ) : paso === 'revisar' || paso === 'guardando' ? (
            <div>
              <h2 className="text-2xl" style={titulo}>Revisa tu pedido</h2>
              <Lineas lineas={lineasValidas(b.lineas)} />
              <dl className="mt-3 text-sm space-y-1">
                <div className="flex justify-between gap-3"><dt className="text-[#6d655b]">Recogida</dt><dd className="font-medium text-right first-letter:uppercase">{diaCorto(b.fecha, hoy)} a las {b.hora}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-[#6d655b]">A nombre de</dt><dd className="font-medium text-right">{b.nombre} · {b.telefono}</dd></div>
                {b.notas && <div className="flex justify-between gap-3"><dt className="text-[#6d655b]">Notas</dt><dd className="font-medium text-right break-words min-w-0">{b.notas}</dd></div>}
              </dl>
              <p className="mt-2 text-sm text-[#6d655b]">Pagas al recoger, con tarjeta o en efectivo.</p>
              {fallo && <div className="mt-4"><Aviso tipo="error">{fallo}</Aviso></div>}
              <div className="mt-5 flex flex-wrap gap-3">
                <button className="rounded-lg border border-[#d9cfc0] px-4 py-3 font-semibold" onClick={() => setPaso('form')} disabled={paso === 'guardando'}>Cambiar</button>
                <button className="flex-1 rounded-lg px-5 py-3 font-bold text-white disabled:opacity-60" style={{ background: ROJO }} onClick={confirmar} disabled={paso === 'guardando'}>
                  {paso === 'guardando' ? 'Enviando…' : `Hacer pedido · ${euros(total(b.lineas))}`}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); revisar() }} noValidate className="space-y-5">
              <div id="s-lineas" tabIndex={-1}>
                <h2 className="text-2xl" style={titulo}>Tu pedido</h2>
                {n === 0 ? <p className="mt-2 text-[#6d655b]">Todavía está vacío. Pulsa «+» en los platos que quieras.</p> : <Lineas lineas={lineasValidas(b.lineas)} onSumar={sumar} />}
                {errores.lineas && <p role="alert" className="mt-1.5 text-sm font-medium text-red-700">{errores.lineas}</p>}
              </div>
              <Campo id="s-fecha" label="Día de recogida" error={errores.fecha}>
                <div id="s-fecha" tabIndex={-1} className="flex flex-wrap gap-2">
                  {listaDias.map(d => (
                    <button type="button" key={d.fecha} disabled={d.cerrado} onClick={() => { set('fecha', d.fecha); set('hora', '') }}
                      className={pill(b.fecha === d.fecha) + ' disabled:opacity-35 first-letter:uppercase'}>{d.cerrado ? `${diaCorto(d.fecha, hoy)} (cerrado)` : diaCorto(d.fecha, hoy)}</button>
                  ))}
                </div>
              </Campo>
              <Campo id="s-hora" label="Hora de recogida" error={errores.hora} hint={b.fecha ? `Mínimo ${CONFIG.margenMinutos} min para prepararlo.` : 'Elige primero el día.'}>
                <div id="s-hora" tabIndex={-1} className="grid grid-cols-4 gap-1.5">
                  {b.fecha && horasRecogida(state.pedidos, b.fecha, ahora).map(h => (
                    <button type="button" key={h.hora} disabled={!h.libre} onClick={() => set('hora', h.hora)} title={h.quedan <= 0 ? 'Completo' : undefined}
                      className={`rounded-md border py-1.5 text-sm font-medium tabular-nums ${b.hora === h.hora ? 'bg-[#161412] border-[#161412] text-white' : 'border-[#d9cfc0] hover:border-[#161412]'} disabled:opacity-30 disabled:line-through`}>
                      {h.hora}
                    </button>
                  ))}
                </div>
              </Campo>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                <Campo id="s-nombre" label="Nombre" error={errores.nombre}>
                  <input id="s-nombre" className={inputCls} value={b.nombre} onChange={e => set('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" />
                </Campo>
                <Campo id="s-telefono" label="Teléfono" error={errores.telefono}>
                  <input id="s-telefono" type="tel" className={inputCls} value={b.telefono} onChange={e => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" />
                </Campo>
              </div>
              <Campo id="s-notas" label="Notas (opcional)" error={errores.notas} hint="Alergias, sin wasabi, palillos extra…">
                <input id="s-notas" className={inputCls} value={b.notas} onChange={e => set('notas', e.target.value)} maxLength={200} />
              </Campo>
              <button type="submit" className="w-full rounded-lg px-5 py-3 font-bold text-white" style={{ background: ROJO }}>
                Revisar pedido{n > 0 ? ` · ${euros(total(b.lineas))}` : ''}
              </button>
            </form>
          )}
        </section>
      </main>

      <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-10 grid gap-6 lg:grid-cols-2">
        <MiPedido onCambio={setState} hoy={hoy} />
        <Cocina estado={state} dias={listaDias.filter(d => !d.cerrado).map(d => d.fecha)} onCambio={setState} hoy={hoy} />
      </div>

      {n > 0 && paso === 'form' && (
        <a href="#pedido" onClick={e => { e.preventDefault(); document.getElementById('pedido')?.scrollIntoView({ behavior: 'smooth' }) }}
          className="lg:hidden fixed inset-x-3 bottom-3 z-20 rounded-xl px-5 py-3.5 font-bold text-white flex justify-between shadow-lg" style={{ background: ROJO }}>
          <span>Ver pedido · {n} {n === 1 ? 'plato' : 'platos'}</span><span>{euros(total(b.lineas))}</span>
        </a>
      )}
    </div>
  )
}

function Tarjeta({ p, cantidad, onSumar }: { p: Plato; cantidad: number; onSumar: (d: number) => void }) {
  return (
    <article className={`rounded-2xl bg-white border p-3.5 flex gap-3 ${cantidad ? 'border-[#161412]' : 'border-[#e6dccd]'}`}>
      <Icono cat={p.cat} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold leading-tight">{p.nombre}</h3>
          <span className="font-bold whitespace-nowrap">{euros(p.precio)}</span>
        </div>
        <p className="text-sm text-[#6d655b] mt-0.5">{p.desc}{p.piezas ? ` · ${p.piezas} piezas` : ''}</p>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {p.nuevo && <span className="rounded px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ background: ROJO }}>NUEVO</span>}
          {p.veg && <span className="rounded px-1.5 py-0.5 text-[11px] font-semibold bg-[#e3efd9] text-[#2f5a1d]">Vegetariano</span>}
          {p.picante && <span className="rounded px-1.5 py-0.5 text-[11px] font-semibold bg-[#fde2dc] text-[#9b2a17]">Picante</span>}
          {p.alergenos.map(a => <span key={a} className="rounded px-1.5 py-0.5 text-[11px] bg-[#f1ebe1] text-[#5a5248]">{ALERGENOS[a]}</span>)}
        </div>
        <div className="mt-2 flex items-center justify-end gap-2">
          {cantidad > 0 && <>
            <button aria-label={`Quitar un ${p.nombre}`} className="h-9 w-9 rounded-full border border-[#d9cfc0] text-lg" onClick={() => onSumar(-1)}>−</button>
            <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{cantidad}</span>
          </>}
          <button aria-label={`Añadir ${p.nombre}`} className="h-9 min-w-9 px-3 rounded-full font-bold text-white disabled:opacity-40" style={{ background: TINTA }} disabled={cantidad >= CONFIG.maxUnidades} onClick={() => onSumar(1)}>
            {cantidad ? '+' : '+ Añadir'}
          </button>
        </div>
      </div>
    </article>
  )
}

function Lineas({ lineas, onSumar }: { lineas: ReturnType<typeof lineasValidas>; onSumar?: (id: string, d: number) => void }) {
  return (
    <div className="mt-3">
      <ul className="divide-y divide-[#eee6da]">
        {lineas.map(l => (
          <li key={l.platoId} className="py-2 flex items-center gap-2">
            {onSumar ? (
              <span className="flex items-center gap-1">
                <button type="button" aria-label={`Quitar un ${l.nombre}`} className="h-7 w-7 rounded-full border border-[#d9cfc0]" onClick={() => onSumar(l.platoId, -1)}>−</button>
                <span className="w-5 text-center font-bold tabular-nums">{l.cantidad}</span>
                <button type="button" aria-label={`Añadir ${l.nombre}`} className="h-7 w-7 rounded-full border border-[#d9cfc0]" onClick={() => onSumar(l.platoId, 1)}>+</button>
              </span>
            ) : <span className="font-bold tabular-nums">{l.cantidad} ×</span>}
            <span className="flex-1 min-w-0 truncate">{l.nombre}</span>
            <span className="tabular-nums">{euros(l.precio * l.cantidad)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 pt-2 border-t-2 border-[#161412] flex justify-between font-bold text-lg"><span>Total</span><span>{euros(lineas.reduce((t, l) => t + l.precio * l.cantidad, 0))}</span></p>
    </div>
  )
}

function Hecho({ p, dia, onOtro }: { p: Pedido; dia: string; onOtro: () => void }) {
  const texto = textoWhatsApp(p, dia)
  return (
    <div className="text-center py-2">
      <p className="font-semibold" style={{ color: ROJO }}>Pedido recibido</p>
      <p className="text-5xl my-2 select-all" style={titulo}>{p.codigo}</p>
      <p className="text-lg first-letter:uppercase">{dia} a las {p.hora} · {euros(p.total)}</p>
      <p className="mt-2 text-sm text-[#6d655b]">Con este código y tu teléfono puedes ver cómo va o cancelarlo mientras no hayamos empezado.</p>
      <div className="mt-4 flex flex-col gap-2">
        <a className="rounded-lg bg-[#25d366] px-4 py-3 font-bold text-[#0b3d1f]" href={'https://wa.me/?text=' + encodeURIComponent(texto)} target="_blank" rel="noreferrer">Enviar también por WhatsApp</a>
        <div className="flex justify-center gap-2">
          <Copiar texto={p.codigo} />
          <button className="rounded-lg border border-[#d9cfc0] px-3 py-2 text-sm font-semibold" onClick={onOtro}>Hacer otro pedido</button>
        </div>
      </div>
      <details className="mt-4 text-left text-sm">
        <summary className="cursor-pointer text-[#6d655b]">Ver el mensaje de WhatsApp</summary>
        <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-[#f4efe6] p-3 font-sans">{texto}</pre>
      </details>
    </div>
  )
}

function MiPedido({ onCambio, hoy }: { onCambio: (s: EstadoSushi) => void; hoy: string }) {
  const [cod, setCod] = useState('')
  const [tel, setTel] = useState('')
  const [p, setP] = useState<Pedido | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  return (
    <section className="rounded-2xl bg-white border border-[#e6dccd] p-5">
      <h2 className="text-xl" style={titulo}>¿Cómo va mi pedido?</h2>
      <form className="mt-3 grid grid-cols-2 gap-3" onSubmit={e => {
        e.preventDefault()
        const x = buscar(store.cargar().state, cod, tel)
        setP(x ?? null)
        setConfirmar(false)
        setMsg(x ? null : { tipo: 'error', texto: 'No encontramos un pedido con ese código y teléfono.' })
      }}>
        <input aria-label="Código" placeholder="KZ-0001" className={inputCls} value={cod} onChange={e => setCod(e.target.value)} />
        <input aria-label="Teléfono" placeholder="Teléfono" type="tel" className={inputCls} value={tel} onChange={e => setTel(e.target.value)} />
        <button className="col-span-2 rounded-lg border-2 border-[#161412] py-2.5 font-bold">Consultar</button>
      </form>
      {msg && <div className="mt-3"><Aviso tipo={msg.tipo}>{msg.texto}</Aviso></div>}
      {p && (
        <div className="mt-4 rounded-xl bg-[#f4efe6] p-4">
          <p className="font-bold">{p.codigo} · {NOMBRE_ESTADO[p.estado]}</p>
          <p className="text-sm first-letter:uppercase">{diaCorto(p.fecha, hoy)} a las {p.hora} · {euros(p.total)}</p>
          {p.estado !== 'cancelado' && (
            <div className="mt-3 flex gap-1" aria-hidden>
              {PASOS.map((s, i) => <span key={s} className="h-1.5 flex-1 rounded-full" style={{ background: i <= PASOS.indexOf(p.estado) ? ROJO : '#d9cfc0' }} />)}
            </div>
          )}
          {p.estado === 'recibido' && (confirmar ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span>¿Cancelar el pedido?</span>
              <button className="rounded-lg bg-red-700 px-3 py-2 text-white font-semibold" onClick={() => {
                const r = store.operar(s => cancelar(s, cod, tel))
                if (r.ok) { onCambio(r.state); setP(r.result); setMsg({ tipo: 'ok', texto: 'Pedido cancelado.' }) }
                else setMsg({ tipo: 'error', texto: r.error })
                setConfirmar(false)
              }}>Sí, cancelar</button>
              <button className="rounded-lg border px-3 py-2" onClick={() => setConfirmar(false)}>No</button>
            </div>
          ) : (
            <button className="mt-3 text-red-700 font-semibold underline" onClick={() => setConfirmar(true)}>Cancelar pedido</button>
          ))}
        </div>
      )}
    </section>
  )
}

function Cocina({ estado, dias, onCambio, hoy }: { estado: EstadoSushi; dias: string[]; onCambio: (s: EstadoSushi) => void; hoy: string }) {
  const [dia, setDia] = useState(dias[0] ?? '')
  const [msg, setMsg] = useState('')
  const delDia = estado.pedidos.filter(p => p.fecha === dia && p.estado !== 'cancelado').sort((a, b) => a.hora.localeCompare(b.hora))
  const caja = delDia.reduce((t, p) => t + p.total, 0)
  return (
    <section className="rounded-2xl bg-[#161412] text-[#f4efe6] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl" style={titulo}>Pantalla de cocina</h2>
        <select aria-label="Día" className="rounded-lg bg-white/10 px-2 py-1.5 text-sm" value={dia} onChange={e => setDia(e.target.value)}>
          {dias.map(d => <option key={d} value={d} className="text-black">{diaCorto(d, hoy).replace(/^./, c => c.toUpperCase())}</option>)}
        </select>
      </div>
      <p className="mt-1 text-sm text-white/60">{delDia.length} {delDia.length === 1 ? 'pedido' : 'pedidos'} · {euros(caja)}</p>
      {msg && <div className="mt-3 text-[#161412]"><Aviso tipo="error">{msg}</Aviso></div>}
      <ul className="mt-3 space-y-2 text-sm">
        {delDia.length === 0 && <li className="text-white/60">Sin pedidos este día. Prueba «Cargar ejemplo».</li>}
        {delDia.map(p => {
          const sig = PASOS[PASOS.indexOf(p.estado) + 1]
          return (
            <li key={p.codigo} className="rounded-lg bg-white/5 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">{p.hora} · {p.codigo} · {p.nombre.split(' ')[0]}</span>
                {sig ? (
                  <button className="rounded-md px-2.5 py-1 text-xs font-bold text-white whitespace-nowrap" style={{ background: ROJO }} onClick={() => {
                    const r = store.operar(s => avanzar(s, p.codigo, p.estado))
                    if (r.ok) { onCambio(r.state); setMsg('') } else { setMsg(r.error); onCambio(store.cargar().state) }
                  }}>→ {NOMBRE_ESTADO[sig]}</button>
                ) : <span className="text-xs text-white/50">Recogido ✓</span>}
              </div>
              <p className="text-white/70 mt-0.5">{p.lineas.map(l => `${l.cantidad}× ${l.nombre}`).join(', ')}</p>
              {p.notas && <p className="mt-0.5 font-semibold" style={{ color: '#ff8a73' }}>⚠ {p.notas}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
