import { useMemo, useState } from 'react'
import { aMinutos, crearStore, diaLargo, euros, fechaDesdeIso, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, useIrAlCambiar } from '../../ui'
import {
  buscar, cancelar, capaces, CONFIG, crearCita, CUALQUIERA, datosEjemplo, dias, duracion, elegidos, esEstado, horas as calcularHoras, nombreDe,
  precio, PROFESIONALES, SERVICIOS, vacio, validar, type Borrador, type Cita, type Errores, type EstadoPelu,
} from './logic'

const store = crearStore('demo.peluqueria.v1', vacio, esEstado)
const fmtCorto = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const VACIO: Borrador = { fecha: '', hora: '', servicios: [], profesionalId: CUALQUIERA, nombre: '', telefono: '' }
const CIRUELA = '#5b2a3c'
const serif = { fontFamily: '"Instrument Serif", Georgia, serif', fontWeight: 400 } as const
const durTexto = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`)
const COLORES: Record<string, string> = { laura: '#c98b8b', ivan: '#7f9c8a', noa: '#c9a46b' }

export default function Peluqueria() {
  const { state, setState, restaurado } = useStore(store)
  const listaDias = useMemo(() => dias(new Date()), [])
  const [b, setB] = useState<Borrador>(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [paso, setPaso] = useState<'form' | 'revisar' | 'guardando' | 'hecho'>('form')
  const [op, setOp] = useState('')
  const [fallo, setFallo] = useState('')
  const [hecha, setHecha] = useState<Cita | null>(null)
  useIrAlCambiar(paso, 'flujo')

  const mins = duracion(b.servicios)
  const puedenHacerlo = capaces(b.servicios).map(p => p.id)
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB(x => ({ ...x, [k]: v }))
    setErrores(e => ({ ...e, [k]: undefined }))
  }
  const toggleServicio = (id: string) => {
    const servicios = b.servicios.includes(id) ? b.servicios.filter(x => x !== id) : [...b.servicios, id]
    const sigue = b.profesionalId === CUALQUIERA || capaces(servicios).some(p => p.id === b.profesionalId)
    setB(x => ({ ...x, servicios, hora: '', profesionalId: sigue ? x.profesionalId : CUALQUIERA }))
    setErrores(e => ({ ...e, servicios: undefined, hora: undefined, profesionalId: undefined }))
  }

  const revisar = () => {
    const e = validar(b, state.citas, new Date())
    setErrores(e)
    if (Object.keys(e).length === 0) {
      setOp(nuevoIdOperacion())
      setFallo('')
      setPaso('revisar')
    } else document.getElementById('p-' + Object.keys(e)[0])?.focus()
  }

  const confirmar = () => {
    setPaso('guardando')
    const res = store.operar(s => crearCita(s, b, new Date(), op))
    if (res.ok) {
      setState(res.state)
      setHecha(res.result)
      setPaso('hecho')
    } else if (res.error === MENSAJE_FALLO) {
      setFallo(res.error)
      setPaso('revisar')
    } else {
      const fresco = store.cargar().state
      setState(fresco)
      setErrores(validar(b, fresco.citas, new Date()))
      setFallo(res.error)
      setPaso('form')
    }
  }

  const listaHoras = b.fecha && mins > 0 && puedenHacerlo.length ? calcularHoras(state.citas, b, new Date()) : []
  const chip = (sel: boolean) => `rounded-xl border px-3 py-2.5 text-left transition ${sel ? 'border-[#5b2a3c] bg-[#5b2a3c] text-white' : 'border-[#e2cfc6] bg-white hover:border-[#5b2a3c]'}`

  return (
    <div className="min-h-full bg-[#f7f1ec] text-[#2d1c22]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar
        negocio={CONFIG.negocio}
        onEjemplo={() => { const s = datosEjemplo(new Date()); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
        onBorrar={() => { const s = vacio(); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
      />
      <header className="border-b border-[#e2cfc6]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 sm:py-14 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="tracking-[0.3em] uppercase text-xs font-semibold" style={{ color: CIRUELA }}>{CONFIG.negocio} · Peluquería</p>
            <h1 className="text-5xl sm:text-7xl leading-[0.95] mt-3" style={serif}>Tu cita, <em>a tu manera</em></h1>
            <p className="mt-4 max-w-xl text-[#6b5157]">Elige servicios, con quién y cuándo. Ves la duración y el precio antes de confirmar.</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <dt className="text-[#8c6f75]">Martes a sábado</dt><dd className="whitespace-nowrap">10:00 – 14:00</dd>
            <dt /><dd className="whitespace-nowrap">16:00 – 20:00</dd>
            <dt className="text-[#8c6f75]">Domingo y lunes</dt><dd>Cerrado</dd>
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section id="flujo" className="rounded-3xl bg-white/80 p-5 sm:p-7 min-w-0 scroll-mt-4 border border-[#eadbd3]">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && paso !== 'revisar' && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}

          {paso === 'hecho' && hecha ? (
            <div className="text-center py-6">
              <p className="font-semibold" style={{ color: CIRUELA }}>¡Te esperamos!</p>
              <p className="text-6xl my-3 select-all" style={serif}>{hecha.codigo}</p>
              <p className="text-lg first-letter:uppercase">{diaLargo(hecha.fecha)} a las {hecha.hora} con {nombreDe(hecha.profesionalId)}</p>
              <p className="mt-1 text-[#6b5157]">{elegidos(hecha.servicios).map(s => s.nombre).join(' + ')} · {durTexto(hecha.minutos)} · {euros(hecha.precio)}</p>
              <p className="mt-3 text-sm text-[#6b5157]">Con este código y tu teléfono puedes cancelar si te surge algo.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Copiar texto={hecha.codigo} />
                <button className="rounded-full px-5 py-2 font-semibold text-white" style={{ background: CIRUELA }} onClick={() => { setB({ ...VACIO, nombre: b.nombre, telefono: b.telefono }); setPaso('form') }}>Pedir otra cita</button>
              </div>
            </div>
          ) : paso === 'revisar' || paso === 'guardando' ? (
            <div>
              <h2 className="text-4xl" style={serif}>Revisa tu cita</h2>
              <dl className="mt-5 divide-y divide-[#eadbd3] border-y border-[#eadbd3]">
                {[
                  ['Servicios', elegidos(b.servicios).map(s => s.nombre).join(' + ')],
                  ['Con', b.profesionalId === CUALQUIERA ? 'Quien esté libre' : nombreDe(b.profesionalId)],
                  ['Día', diaLargo(b.fecha)],
                  ['Hora', `${b.hora} (unos ${durTexto(mins)})`],
                  ['Nombre', b.nombre],
                  ['Teléfono', b.telefono],
                  ['Precio', euros(precio(b.servicios))],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-[#8c6f75] shrink-0">{k}</dt>
                    <dd className="font-medium text-right first-letter:uppercase min-w-0 break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              {fallo && <div className="mt-5"><Aviso tipo="error">{fallo}</Aviso></div>}
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-full border border-[#d8c2b8] px-5 py-3 font-semibold" onClick={() => setPaso('form')} disabled={paso === 'guardando'}>Volver y cambiar</button>
                <button className="rounded-full px-6 py-3 font-semibold text-white disabled:opacity-60" style={{ background: CIRUELA }} onClick={confirmar} disabled={paso === 'guardando'}>
                  {paso === 'guardando' ? 'Guardando…' : 'Confirmar cita'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); revisar() }} noValidate className="space-y-7">
              <Campo id="p-servicios" label="Servicios" error={errores.servicios} hint="Puedes elegir varios: se suman tiempo y precio.">
                <div id="p-servicios" tabIndex={-1} className="grid gap-2 sm:grid-cols-2">
                  {SERVICIOS.map(s => {
                    const sel = b.servicios.includes(s.id)
                    return (
                      <button type="button" key={s.id} aria-pressed={sel} onClick={() => toggleServicio(s.id)} className={chip(sel) + ' flex justify-between gap-3'}>
                        <span><span className="block font-semibold">{s.nombre}</span><span className={`text-sm ${sel ? 'text-white/75' : 'text-[#8c6f75]'}`}>{durTexto(s.minutos)}</span></span>
                        <span className="font-semibold whitespace-nowrap">{euros(s.precio)}</span>
                      </button>
                    )
                  })}
                </div>
              </Campo>
              {mins > 0 && (
                <p className="rounded-2xl bg-[#f1e4de] px-4 py-3 flex flex-wrap justify-between gap-2">
                  <span>Duración: <b>{durTexto(mins)}</b></span>
                  <span>Total: <b className="text-lg">{euros(precio(b.servicios))}</b></span>
                </p>
              )}

              <Campo id="p-profesionalId" label="¿Con quién?" error={errores.profesionalId}>
                <div id="p-profesionalId" tabIndex={-1} className="grid gap-2 grid-cols-2 sm:grid-cols-4">
                  {[{ id: CUALQUIERA, nombre: 'Me da igual', papel: 'Quien esté libre' }, ...PROFESIONALES].map(p => {
                    const puede = p.id === CUALQUIERA || !b.servicios.length || puedenHacerlo.includes(p.id)
                    const sel = b.profesionalId === p.id
                    return (
                      <button type="button" key={p.id} disabled={!puede} aria-pressed={sel} onClick={() => { set('profesionalId', p.id); set('hora', '') }} className={chip(sel) + ' disabled:opacity-35'}>
                        <span className="flex items-center gap-2">
                          <span className="h-7 w-7 shrink-0 rounded-full grid place-items-center text-sm font-bold text-white" style={{ background: COLORES[p.id] ?? '#b9a2a8' }}>{p.nombre[0]}</span>
                          <span className="font-semibold">{p.nombre}</span>
                        </span>
                        <span className={`block text-xs mt-1 ${sel ? 'text-white/75' : 'text-[#8c6f75]'}`}>{puede ? p.papel : 'No hace este servicio'}</span>
                      </button>
                    )
                  })}
                </div>
              </Campo>

              <Campo id="p-fecha" label="Día" error={errores.fecha}>
                <div id="p-fecha" tabIndex={-1} className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
                  {listaDias.map(d => {
                    const f = fechaDesdeIso(d.fecha)
                    const sel = b.fecha === d.fecha
                    return (
                      <button type="button" key={d.fecha} disabled={d.cerrado} onClick={() => { set('fecha', d.fecha); set('hora', '') }}
                        className={`snap-start shrink-0 w-16 rounded-2xl border py-2 text-center transition ${sel ? 'bg-[#5b2a3c] border-[#5b2a3c] text-white' : 'border-[#e2cfc6] bg-white hover:border-[#5b2a3c]'} disabled:opacity-30`}>
                        <span className="block text-xs capitalize">{fmtCorto.format(f).replace('.', '')}</span>
                        <span className="block text-2xl" style={serif}>{f.getDate()}</span>
                        <span className="block text-xs">{fmtMes.format(f).replace('.', '')}</span>
                      </button>
                    )
                  })}
                </div>
              </Campo>

              <Campo id="p-hora" label="Hora" error={errores.hora} hint={!mins ? 'Elige primero los servicios.' : !b.fecha ? 'Elige primero el día.' : undefined}>
                <div id="p-hora" tabIndex={-1} className="space-y-3">
                  {[true, false].map(manana => {
                    const lista = listaHoras.filter(h => h.manana === manana)
                    if (!lista.length) return null
                    const libres = lista.filter(h => h.libre)
                    return (
                      <div key={String(manana)}>
                        <p className="text-sm text-[#8c6f75] mb-1.5">{manana ? 'Mañana' : 'Tarde'}{!libres.length && ' · completo'}</p>
                        <div className="flex flex-wrap gap-2">
                          {libres.map(h => (
                            <button type="button" key={h.hora} onClick={() => set('hora', h.hora)}
                              className={`rounded-full border px-3.5 py-1.5 font-medium tabular-nums transition ${b.hora === h.hora ? 'bg-[#5b2a3c] border-[#5b2a3c] text-white' : 'border-[#e2cfc6] bg-white hover:border-[#5b2a3c]'}`}>
                              {h.hora}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Campo>

              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="p-nombre" label="Nombre" error={errores.nombre}>
                  <input id="p-nombre" className={inputCls} value={b.nombre} onChange={e => set('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" />
                </Campo>
                <Campo id="p-telefono" label="Teléfono" error={errores.telefono}>
                  <input id="p-telefono" type="tel" className={inputCls} value={b.telefono} onChange={e => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" />
                </Campo>
              </div>
              <button type="submit" className="w-full sm:w-auto rounded-full px-7 py-3 font-semibold text-white" style={{ background: CIRUELA }}>Revisar cita</button>
            </form>
          )}
        </section>

        <aside className="space-y-6 min-w-0">
          <MiCita onCambio={setState} />
          <Agenda estado={state} dias={listaDias.filter(d => !d.cerrado).map(d => d.fecha)} />
        </aside>
      </main>
    </div>
  )
}

function MiCita({ onCambio }: { onCambio: (s: EstadoPelu) => void }) {
  const [cod, setCod] = useState('')
  const [tel, setTel] = useState('')
  const [encontrada, setEncontrada] = useState<Cita | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  return (
    <section className="rounded-3xl bg-white/80 border border-[#eadbd3] p-5">
      <h2 className="text-3xl" style={serif}>Ya tengo cita</h2>
      <form className="mt-3 grid grid-cols-2 gap-3" onSubmit={e => {
        e.preventDefault()
        const c = buscar(store.cargar().state, cod, tel)
        setEncontrada(c ?? null)
        setConfirmar(false)
        setMsg(c ? null : { tipo: 'error', texto: 'No encontramos una cita con ese código y teléfono.' })
      }}>
        <input aria-label="Código" placeholder="NAC-0001" className={inputCls} value={cod} onChange={e => setCod(e.target.value)} />
        <input aria-label="Teléfono" placeholder="Teléfono" type="tel" className={inputCls} value={tel} onChange={e => setTel(e.target.value)} />
        <button className="col-span-2 rounded-full border py-2.5 font-semibold" style={{ borderColor: CIRUELA, color: CIRUELA }}>Buscar</button>
      </form>
      {msg && <div className="mt-3"><Aviso tipo={msg.tipo}>{msg.texto}</Aviso></div>}
      {encontrada && (
        <div className="mt-4 rounded-2xl bg-[#f1e4de] p-4">
          <p className="font-bold">{encontrada.codigo} · {encontrada.estado === 'confirmada' ? 'Confirmada' : 'Cancelada'}</p>
          <p className="first-letter:uppercase">{diaLargo(encontrada.fecha)}, {encontrada.hora} con {nombreDe(encontrada.profesionalId)}</p>
          <p className="text-sm text-[#6b5157]">{elegidos(encontrada.servicios).map(s => s.nombre).join(' + ')}</p>
          {encontrada.estado === 'confirmada' && (confirmar ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span>¿Seguro que quieres cancelarla?</span>
              <button className="rounded-full bg-red-700 px-4 py-2 text-white font-semibold" onClick={() => {
                const r = store.operar(s => cancelar(s, cod, tel))
                if (r.ok) { onCambio(r.state); setEncontrada(r.result); setMsg({ tipo: 'ok', texto: 'Cita cancelada. Gracias por avisar.' }) }
                else setMsg({ tipo: 'error', texto: r.error })
                setConfirmar(false)
              }}>Sí, cancelar</button>
              <button className="rounded-full border px-4 py-2" onClick={() => setConfirmar(false)}>No</button>
            </div>
          ) : (
            <button className="mt-3 text-red-700 font-semibold underline" onClick={() => setConfirmar(true)}>Cancelar cita</button>
          ))}
        </div>
      )}
    </section>
  )
}

const INICIO = aMinutos(CONFIG.turnos[0].inicio)
const FIN = aMinutos(CONFIG.turnos[CONFIG.turnos.length - 1].fin)
const PX = 0.75 // píxeles por minuto

function Agenda({ estado, dias }: { estado: EstadoPelu; dias: string[] }) {
  const [dia, setDia] = useState(dias[0] ?? '')
  const delDia = estado.citas.filter(c => c.fecha === dia && c.estado === 'confirmada')
  const comida = { top: (aMinutos(CONFIG.turnos[0].fin) - INICIO) * PX, h: (aMinutos(CONFIG.turnos[1].inicio) - aMinutos(CONFIG.turnos[0].fin)) * PX }
  return (
    <section className="rounded-3xl bg-[#2d1c22] text-[#f7f1ec] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-3xl" style={serif}>Agenda del salón</h2>
        <select aria-label="Día" className="rounded-lg bg-white/10 px-2 py-1.5 text-sm" value={dia} onChange={e => setDia(e.target.value)}>
          {dias.map(d => <option key={d} value={d} className="text-black">{diaLargo(d).replace(/^./, c => c.toUpperCase())}</option>)}
        </select>
      </div>
      <div className="mt-4 grid grid-cols-[2.5rem_repeat(3,minmax(0,1fr))] gap-1.5 text-xs">
        <span />
        {PROFESIONALES.map(p => <span key={p.id} className="text-center font-semibold truncate">{p.nombre}</span>)}
        <div className="relative" style={{ height: (FIN - INICIO) * PX }}>
          {Array.from({ length: (FIN - INICIO) / 60 + 1 }, (_, i) => (
            <span key={i} className="absolute -translate-y-1/2 text-white/50" style={{ top: i * 60 * PX }}>{INICIO / 60 + i}:00</span>
          ))}
        </div>
        {PROFESIONALES.map(p => (
          <div key={p.id} className="relative rounded-md bg-white/5" style={{ height: (FIN - INICIO) * PX }}>
            <div className="absolute inset-x-0 bg-[repeating-linear-gradient(45deg,transparent_0_4px,rgba(255,255,255,.06)_4px_8px)]" style={{ top: comida.top, height: comida.h }} />
            {delDia.filter(c => c.profesionalId === p.id).map(c => (
              <div key={c.codigo} className="absolute inset-x-0.5 rounded-md px-1.5 py-0.5 overflow-hidden text-[#2d1c22] leading-tight"
                style={{ top: (aMinutos(c.hora) - INICIO) * PX, height: c.minutos * PX - 2, background: COLORES[p.id] }} title={`${c.hora} · ${c.nombre}`}>
                <span className="font-semibold">{c.hora}</span> <span className="opacity-80">{c.nombre.split(' ')[0]}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      {delDia.length === 0 && <p className="mt-3 text-sm text-white/60">Sin citas este día. Prueba «Cargar ejemplo».</p>}
    </section>
  )
}
