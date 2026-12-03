import { useMemo, useState } from 'react'
import { aMinutos, crearStore, diaLargo, euros, fechaDesdeIso, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, useIrAlCambiar } from '../../ui'
import {
  avanzar, buscar, cancelar, CONFIG, crearCita, datosEjemplo, dias, duracion, esEstado, horasLibres, mostrarMatricula, NOMBRE_ESTADO, ocupacion,
  PASOS, precioDesde, SERVICIOS, vacio, validar, type Borrador, type Cita, type Errores, type EstadoTaller,
} from './logic'

const store = crearStore('demo.taller.v1', vacio, esEstado)
const fmtCorto = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const VACIO: Borrador = { fecha: '', hora: '', servicios: [], matricula: '', coche: '', nombre: '', telefono: '', espera: true }
const AMARILLO = '#f5b301'
const titulo = { fontFamily: 'Archivo, Inter, sans-serif', fontWeight: 800 } as const
const durTexto = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`)

export default function Taller() {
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
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB(x => ({ ...x, [k]: v }))
    setErrores(e => ({ ...e, [k]: undefined }))
  }
  const toggleServicio = (id: string) => {
    const servicios = b.servicios.includes(id) ? b.servicios.filter(x => x !== id) : [...b.servicios, id]
    setB(x => ({ ...x, servicios, hora: '' }))
    setErrores(e => ({ ...e, servicios: undefined, hora: undefined }))
  }

  const revisar = () => {
    const e = validar(b, state.citas, new Date())
    setErrores(e)
    if (Object.keys(e).length === 0) {
      setOp(nuevoIdOperacion())
      setFallo('')
      setPaso('revisar')
    } else document.getElementById('t-' + Object.keys(e)[0])?.focus()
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

  const horas = b.fecha && mins > 0 ? horasLibres(state.citas, b.fecha, mins, new Date()) : []

  return (
    <div className="min-h-full bg-[#eceef1] text-[#16191d]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar
        negocio={CONFIG.negocio}
        onEjemplo={() => { const s = datosEjemplo(new Date()); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
        onBorrar={() => { const s = vacio(); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
      />
      <header className="bg-[#16191d] text-white border-b-[6px]" style={{ borderColor: AMARILLO }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-semibold uppercase tracking-[0.18em] text-sm" style={{ color: AMARILLO }}>{CONFIG.negocio}</p>
            <h1 className="text-4xl sm:text-5xl leading-[1.02] tracking-tight mt-2 uppercase" style={titulo}>Pide cita para tu coche</h1>
            <p className="mt-3 max-w-xl text-white/75">Elige qué necesitas, ve el precio orientativo y el hueco que mejor te venga. Después sigue el estado de tu coche con tu código.</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <dt className="text-white/60">Lunes a viernes</dt><dd className="whitespace-nowrap">9:00 – 14:00</dd>
            <dt className="text-white/60" />
            <dd className="whitespace-nowrap">15:30 – 19:00</dd>
            <dt className="text-white/60">Elevadores</dt><dd>{CONFIG.elevadores}</dd>
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section id="flujo" className="rounded-xl bg-white p-5 sm:p-7 shadow-sm min-w-0 scroll-mt-4">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && paso !== 'revisar' && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}

          {paso === 'hecho' && hecha ? (
            <div className="text-center py-6">
              <p className="font-semibold">Cita confirmada</p>
              <p className="text-5xl sm:text-6xl tracking-tight my-3 select-all" style={titulo}>{hecha.codigo}</p>
              <p className="text-lg first-letter:uppercase">{diaLargo(hecha.fecha)} a las {hecha.hora} · {mostrarMatricula(hecha.matricula)}</p>
              <p className="mt-2 text-neutral-600">Con este código y tu matrícula puedes ver en qué punto está tu coche o cancelar la cita.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Copiar texto={hecha.codigo} />
                <button className="rounded-lg px-4 py-2 font-bold text-[#16191d]" style={{ background: AMARILLO }} onClick={() => { setB({ ...VACIO, nombre: b.nombre, telefono: b.telefono }); setPaso('form') }}>Pedir otra cita</button>
              </div>
            </div>
          ) : paso === 'revisar' || paso === 'guardando' ? (
            <div>
              <h2 className="text-2xl uppercase" style={titulo}>Revisa tu cita</h2>
              <dl className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
                {[
                  ['Servicios', SERVICIOS.filter(s => b.servicios.includes(s.id)).map(s => s.nombre).join(', ')],
                  ['Duración aproximada', durTexto(mins)],
                  ['Día', diaLargo(b.fecha)],
                  ['Hora', b.hora],
                  ['Coche', `${b.coche} · ${mostrarMatricula(b.matricula)}`],
                  ['Mientras tanto', b.espera ? 'Espero en el taller' : 'Dejo el coche y vuelvo'],
                  ['Nombre', b.nombre],
                  ['Teléfono', b.telefono],
                  ['Precio orientativo', `desde ${euros(precioDesde(b.servicios))}`],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-neutral-500 shrink-0">{k}</dt>
                    <dd className="font-medium text-right first-letter:uppercase min-w-0 break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-sm text-neutral-500">El precio final depende de las piezas de tu modelo. Te llamamos antes de hacer cualquier trabajo extra.</p>
              {fallo && <div className="mt-5"><Aviso tipo="error">{fallo}</Aviso></div>}
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-lg border border-neutral-300 px-4 py-3 font-semibold" onClick={() => setPaso('form')} disabled={paso === 'guardando'}>Volver y cambiar</button>
                <button className="rounded-lg px-5 py-3 font-bold disabled:opacity-60" style={{ background: AMARILLO }} onClick={confirmar} disabled={paso === 'guardando'}>
                  {paso === 'guardando' ? 'Guardando…' : 'Confirmar cita'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); revisar() }} noValidate className="space-y-7">
              <Campo id="t-servicios" label="1. ¿Qué necesita tu coche?" error={errores.servicios}>
                <div id="t-servicios" tabIndex={-1} className="grid gap-2 sm:grid-cols-2">
                  {SERVICIOS.map(s => {
                    const sel = b.servicios.includes(s.id)
                    return (
                      <label key={s.id} className={`flex gap-3 rounded-lg border-2 p-3 transition ${sel ? 'border-[#16191d] bg-[#fff8e1]' : 'border-neutral-200 hover:border-neutral-400'}`}>
                        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#16191d]" checked={sel} onChange={() => toggleServicio(s.id)} />
                        <span className="min-w-0">
                          <span className="block font-semibold">{s.nombre}</span>
                          <span className="block text-sm text-neutral-500">{s.detalle}</span>
                          <span className="block text-sm mt-1"><b>desde {euros(s.desde)}</b> · {durTexto(s.minutos)}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
              </Campo>
              {mins > 0 && (
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-[#16191d] text-white px-4 py-3">
                  <span>Tiempo en taller: <b>{durTexto(mins)}</b></span>
                  <span>Precio orientativo: <b className="text-lg" style={{ color: AMARILLO }}>desde {euros(precioDesde(b.servicios))}</b></span>
                </div>
              )}

              <Campo id="t-fecha" label="2. Día" error={errores.fecha}>
                <div id="t-fecha" tabIndex={-1} className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
                  {listaDias.map(d => {
                    const f = fechaDesdeIso(d.fecha)
                    const sel = b.fecha === d.fecha
                    return (
                      <button type="button" key={d.fecha} disabled={d.cerrado} onClick={() => { set('fecha', d.fecha); set('hora', '') }}
                        className={`snap-start shrink-0 w-16 rounded-lg border-2 py-2 text-center transition ${sel ? 'bg-[#16191d] border-[#16191d] text-white' : 'border-neutral-200 hover:border-neutral-500'} disabled:opacity-30`}>
                        <span className="block text-xs capitalize">{fmtCorto.format(f).replace('.', '')}</span>
                        <span className="block text-xl font-bold">{f.getDate()}</span>
                        <span className="block text-xs">{fmtMes.format(f).replace('.', '')}</span>
                      </button>
                    )
                  })}
                </div>
              </Campo>

              <Campo id="t-hora" label="3. Hora de entrada" error={errores.hora} hint={!mins ? 'Elige primero los servicios.' : !b.fecha ? 'Elige primero el día.' : undefined}>
                <div id="t-hora" tabIndex={-1} className="space-y-3">
                  {CONFIG.turnos.map(t => {
                    const delTurno = horas.filter(h => h.turno === t.nombre)
                    if (!delTurno.length) return b.fecha && mins ? <p key={t.nombre} className="text-sm text-neutral-500">{t.nombre}: no da tiempo a terminar antes de las {t.fin}.</p> : null
                    return (
                      <div key={t.nombre}>
                        <p className="text-sm text-neutral-500 mb-1.5">{t.nombre}</p>
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {delTurno.map(h => (
                            <button type="button" key={h.hora} disabled={!h.libre} onClick={() => set('hora', h.hora)}
                              className={`rounded-lg border-2 py-2 font-semibold transition ${b.hora === h.hora ? 'bg-[#16191d] border-[#16191d] text-white' : 'border-neutral-200 hover:border-neutral-500'} disabled:opacity-30 disabled:line-through`}>
                              {h.hora}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Campo>

              <fieldset className="space-y-4">
                <legend className="font-semibold mb-1.5">4. Tu coche y tus datos</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo id="t-matricula" label="Matrícula" error={errores.matricula}>
                    <div className="flex rounded-lg border-2 border-[#16191d] overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#2563eb]">
                      <span className="bg-[#1d4ed8] text-white text-[10px] font-bold px-1.5 flex flex-col justify-end pb-1">E</span>
                      <input id="t-matricula" className="w-full px-3 py-2 text-xl font-bold tracking-[0.15em] uppercase outline-none" style={{ fontFamily: 'Archivo, monospace' }}
                        placeholder="1234 BCD" value={b.matricula} onChange={e => set('matricula', e.target.value.toUpperCase())} aria-invalid={!!errores.matricula} maxLength={10} autoCapitalize="characters" />
                    </div>
                  </Campo>
                  <Campo id="t-coche" label="Marca y modelo" error={errores.coche}>
                    <input id="t-coche" className={inputCls} placeholder="Seat Ibiza" value={b.coche} onChange={e => set('coche', e.target.value)} aria-invalid={!!errores.coche} maxLength={50} />
                  </Campo>
                  <Campo id="t-nombre" label="Nombre" error={errores.nombre}>
                    <input id="t-nombre" className={inputCls} value={b.nombre} onChange={e => set('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" />
                  </Campo>
                  <Campo id="t-telefono" label="Teléfono" error={errores.telefono}>
                    <input id="t-telefono" type="tel" className={inputCls} value={b.telefono} onChange={e => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" />
                  </Campo>
                </div>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Mientras tanto">
                  {[[true, 'Espero en el taller'], [false, 'Dejo el coche y vuelvo']].map(([v, t]) => (
                    <label key={String(v)} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold ${b.espera === v ? 'border-[#16191d] bg-[#16191d] text-white' : 'border-neutral-200'}`}>
                      <input type="radio" className="sr-only" name="espera" checked={b.espera === v} onChange={() => set('espera', v as boolean)} />{t as string}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="w-full sm:w-auto rounded-lg px-6 py-3 font-bold uppercase tracking-wide" style={{ background: AMARILLO }}>Revisar cita</button>
            </form>
          )}
        </section>

        <aside className="space-y-6 min-w-0">
          <MiCoche onCambio={setState} />
          <PanelTaller estado={state} dias={listaDias.filter(d => !d.cerrado).map(d => d.fecha)} onCambio={setState} />
        </aside>
      </main>
    </div>
  )
}

function Seguimiento({ c }: { c: Cita }) {
  if (c.estado === 'cancelada') return <p className="mt-2 font-semibold text-red-700">Cita cancelada</p>
  const actual = PASOS.indexOf(c.estado)
  return (
    <ol className="mt-3 space-y-0">
      {PASOS.map((p, i) => {
        const hecho = i <= actual
        const cuando = c.historial.find(h => h.estado === p)?.en
        return (
          <li key={p} className="flex gap-3">
            <span className="flex flex-col items-center">
              <span className={`h-4 w-4 rounded-full border-2 ${hecho ? 'border-[#16191d] bg-[#16191d]' : 'border-neutral-300 bg-white'}`} style={i === actual ? { background: AMARILLO, borderColor: '#16191d' } : undefined} />
              {i < PASOS.length - 1 && <span className={`w-0.5 h-6 ${i < actual ? 'bg-[#16191d]' : 'bg-neutral-300'}`} />}
            </span>
            <span className={`-mt-0.5 text-sm ${hecho ? 'font-semibold' : 'text-neutral-400'}`}>
              {NOMBRE_ESTADO[p]}
              {cuando && i > 0 && <span className="font-normal text-neutral-500"> · {new Date(cuando).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function MiCoche({ onCambio }: { onCambio: (s: EstadoTaller) => void }) {
  const [cod, setCod] = useState('')
  const [mat, setMat] = useState('')
  const [encontrada, setEncontrada] = useState<Cita | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null)
  const [confirmar, setConfirmar] = useState(false)

  return (
    <section className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="text-xl uppercase" style={titulo}>¿Cómo va mi coche?</h2>
      <form className="mt-3 grid grid-cols-2 gap-3" onSubmit={e => {
        e.preventDefault()
        const c = buscar(store.cargar().state, cod, mat)
        setEncontrada(c ?? null)
        setConfirmar(false)
        setMsg(c ? null : { tipo: 'error', texto: 'No encontramos una cita con ese código y matrícula.' })
      }}>
        <input aria-label="Código" placeholder="TRN-0001" className={inputCls} value={cod} onChange={e => setCod(e.target.value)} />
        <input aria-label="Matrícula" placeholder="Matrícula" className={inputCls + ' uppercase'} value={mat} onChange={e => setMat(e.target.value)} />
        <button className="col-span-2 rounded-lg border-2 border-[#16191d] py-2.5 font-bold">Consultar</button>
      </form>
      {msg && <div className="mt-3"><Aviso tipo={msg.tipo}>{msg.texto}</Aviso></div>}
      {encontrada && (
        <div className="mt-4 rounded-lg bg-[#eceef1] p-4">
          <p className="font-bold">{encontrada.codigo} · {encontrada.coche} · {mostrarMatricula(encontrada.matricula)}</p>
          <p className="text-sm first-letter:uppercase">{diaLargo(encontrada.fecha)}, {encontrada.hora}</p>
          <Seguimiento c={encontrada} />
          {encontrada.estado === 'confirmada' && (confirmar ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span>¿Cancelar la cita?</span>
              <button className="rounded-lg bg-red-700 px-3 py-2 text-white font-semibold" onClick={() => {
                const r = store.operar(s => cancelar(s, cod, mat, new Date()))
                if (r.ok) { onCambio(r.state); setEncontrada(r.result); setMsg({ tipo: 'ok', texto: 'Cita cancelada. El hueco queda libre para otro cliente.' }) }
                else setMsg({ tipo: 'error', texto: r.error })
                setConfirmar(false)
              }}>Sí, cancelar</button>
              <button className="rounded-lg border px-3 py-2" onClick={() => setConfirmar(false)}>No</button>
            </div>
          ) : (
            <button className="mt-3 text-red-700 font-semibold underline" onClick={() => setConfirmar(true)}>Cancelar cita</button>
          ))}
        </div>
      )}
    </section>
  )
}

function PanelTaller({ estado, dias, onCambio }: { estado: EstadoTaller; dias: string[]; onCambio: (s: EstadoTaller) => void }) {
  const [dia, setDia] = useState(dias[0] ?? '')
  const [msg, setMsg] = useState('')
  const delDia = estado.citas.filter(c => c.fecha === dia && c.estado !== 'cancelada').sort((a, b) => a.hora.localeCompare(b.hora))
  const bloques = CONFIG.turnos.flatMap(t => {
    const out: number[] = []
    for (let m = aMinutos(t.inicio); m < aMinutos(t.fin); m += CONFIG.paso) out.push(m)
    return out
  })
  return (
    <section className="rounded-xl bg-[#16191d] text-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl uppercase" style={titulo}>Panel del taller</h2>
        <select aria-label="Día" className="rounded-lg bg-white/10 px-2 py-1.5 text-sm" value={dia} onChange={e => setDia(e.target.value)}>
          {dias.map(d => <option key={d} value={d} className="text-black">{diaLargo(d).replace(/^./, c => c.toUpperCase())}</option>)}
        </select>
      </div>
      <p className="mt-3 text-xs text-white/60">Elevadores ocupados cada media hora</p>
      <div className="mt-1 flex gap-[3px]" aria-hidden>
        {bloques.map(m => {
          const o = ocupacion(estado.citas, dia, m)
          return <span key={m} className="h-6 flex-1 rounded-sm" style={{ background: o >= CONFIG.elevadores ? AMARILLO : o === 1 ? '#8a6a12' : 'rgba(255,255,255,.12)' }} />
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-white/50"><span>9:00</span><span>14:00 · 15:30</span><span>19:00</span></div>
      {msg && <div className="mt-3 text-[#16191d]"><Aviso tipo="error">{msg}</Aviso></div>}
      <ul className="mt-4 divide-y divide-white/10 text-sm">
        {delDia.length === 0 && <li className="py-2 text-white/60">Sin citas este día. Prueba «Cargar ejemplo».</li>}
        {delDia.map(c => {
          const i = PASOS.indexOf(c.estado)
          const siguiente = PASOS[i + 1]
          return (
            <li key={c.codigo} className="py-2.5 grid grid-cols-[3rem_1fr_auto] items-center gap-2">
              <span className="font-semibold">{c.hora}</span>
              <span className="min-w-0">
                <span className="block truncate">{mostrarMatricula(c.matricula)} · {c.coche}</span>
                <span className="block text-xs text-white/60">{NOMBRE_ESTADO[c.estado]} · {durTexto(c.minutos)}{c.espera ? ' · espera' : ''}</span>
              </span>
              {siguiente ? (
                <button className="rounded-md px-2.5 py-1.5 text-xs font-bold text-[#16191d] whitespace-nowrap" style={{ background: AMARILLO }} onClick={() => {
                  const r = store.operar(s => avanzar(s, c.codigo, c.estado, new Date()))
                  if (r.ok) { onCambio(r.state); setMsg('') } else { setMsg(r.error); onCambio(store.cargar().state) }
                }}>→ {NOMBRE_ESTADO[siguiente]}</button>
              ) : <span className="text-xs text-white/50">✓</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
