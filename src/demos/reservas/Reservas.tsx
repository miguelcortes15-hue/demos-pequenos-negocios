import { useMemo, useState } from 'react'
import { crearStore, diaLargo, fechaDesdeIso, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, plural, useIrAlCambiar } from '../../ui'
import { buscar, cancelar, CONFIG, crearReserva, datosEjemplo, dias, esEstado, horaPasada, libres, ocupadas, vacio, validar, type Borrador, type Errores, type Reserva } from './logic'

const store = crearStore('demo.reservas.v1', vacio, esEstado)
const fmtCorto = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric' })
const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'short' })
const VACIO: Borrador = { fecha: '', hora: '', personas: 2, nombre: '', telefono: '', notas: '' }

export default function Reservas() {
  const { state, setState, restaurado } = useStore(store)
  const ahora = new Date()
  const listaDias = useMemo(() => dias(new Date()), [])
  const [b, setB] = useState<Borrador>(VACIO)
  const [errores, setErrores] = useState<Errores>({})
  const [paso, setPaso] = useState<'form' | 'revisar' | 'guardando' | 'hecho'>('form')
  const [op, setOp] = useState('')
  const [fallo, setFallo] = useState('')
  const [hecha, setHecha] = useState<Reserva | null>(null)
  useIrAlCambiar(paso, 'flujo')

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => {
    setB(x => ({ ...x, [k]: v }))
    setErrores(e => ({ ...e, [k]: undefined }))
  }

  const revisar = () => {
    const e = validar(b, state.reservas, new Date())
    setErrores(e)
    if (Object.keys(e).length === 0) {
      setOp(nuevoIdOperacion())
      setFallo('')
      setPaso('revisar')
    } else document.getElementById('r-' + Object.keys(e)[0])?.focus()
  }

  const confirmar = () => {
    setPaso('guardando')
    const res = store.operar(s => crearReserva(s, b, new Date(), op))
    if (res.ok) {
      setState(res.state)
      setHecha(res.result)
      setPaso('hecho')
    } else if (res.error === MENSAJE_FALLO) {
      setFallo(res.error)
      setPaso('revisar')
    } else {
      setState(store.cargar().state)
      setErrores(validar(b, store.cargar().state.reservas, new Date()))
      setFallo(res.error)
      setPaso('form')
    }
  }

  return (
    <div className="min-h-full bg-[#f6ebe0] text-[#2b1a14]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar
        negocio={CONFIG.negocio}
        onEjemplo={() => { const s = datosEjemplo(new Date()); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
        onBorrar={() => { const s = vacio(); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
      />
      <header className="bg-[#7a1f2b] text-[#fbf3ea]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[#f3c9a8] font-semibold">{CONFIG.negocio}</p>
            <h1 className="text-4xl sm:text-5xl leading-[1.05] tracking-tight mt-1" style={{ fontFamily: 'Fraunces, Georgia, serif', fontWeight: 700 }}>Reserva tu mesa</h1>
            <p className="mt-3 max-w-xl text-[#f3dccb]">Elige día, hora y cuántos sois. Te damos un código para consultar o cancelar cuando quieras.</p>
          </div>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
            <dt className="text-[#f3c9a8]">Comidas</dt><dd className="whitespace-nowrap">13:00 – 16:30</dd>
            <dt className="text-[#f3c9a8]">Cenas</dt><dd className="whitespace-nowrap">20:30 – 23:30</dd>
            <dt className="text-[#f3c9a8]">Lunes</dt><dd>Cerrado</dd>
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section id="flujo" className="rounded-2xl bg-white p-5 sm:p-7 shadow-sm min-w-0 scroll-mt-4">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && paso !== 'revisar' && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}

          {paso === 'hecho' && hecha ? (
            <div className="text-center py-6">
              <p className="font-semibold text-[#7a1f2b]">Reserva confirmada</p>
              <p className="text-5xl sm:text-6xl font-bold tracking-tight my-3 select-all" style={{ fontFamily: 'Fraunces, Georgia, serif' }}>{hecha.codigo}</p>
              <p className="text-lg first-letter:uppercase">{diaLargo(hecha.fecha)} a las {hecha.hora} · {hecha.personas} {hecha.personas === 1 ? 'persona' : 'personas'}</p>
              <p className="mt-2 text-neutral-600">Guarda este código. Con él y tu teléfono puedes consultar o cancelar la reserva.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Copiar texto={hecha.codigo} />
                <button className="rounded-lg bg-[#7a1f2b] px-4 py-2 text-white font-semibold" onClick={() => { setB({ ...VACIO, nombre: b.nombre, telefono: b.telefono }); setPaso('form') }}>Hacer otra reserva</button>
              </div>
            </div>
          ) : paso === 'revisar' || paso === 'guardando' ? (
            <div>
              <h2 className="text-2xl font-bold" style={{ fontFamily: 'Fraunces, Georgia, serif' }}>Revisa tu reserva</h2>
              <dl className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200">
                {[
                  ['Día', diaLargo(b.fecha)],
                  ['Hora', b.hora],
                  ['Personas', String(b.personas)],
                  ['Nombre', b.nombre],
                  ['Teléfono', b.telefono],
                  ['Notas', b.notas || '—'],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-neutral-500">{k}</dt>
                    <dd className="font-medium text-right first-letter:uppercase min-w-0 break-words">{v}</dd>
                  </div>
                ))}
              </dl>
              {fallo && <div className="mt-5"><Aviso tipo="error">{fallo}</Aviso></div>}
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-lg border border-neutral-300 px-4 py-3 font-semibold" onClick={() => setPaso('form')} disabled={paso === 'guardando'}>Volver y cambiar</button>
                <button className="rounded-lg bg-[#7a1f2b] px-5 py-3 font-semibold text-white disabled:opacity-60" onClick={confirmar} disabled={paso === 'guardando'}>
                  {paso === 'guardando' ? 'Guardando…' : 'Confirmar reserva'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={e => { e.preventDefault(); revisar() }} noValidate className="space-y-6">
              <Campo id="r-fecha" label="Día" error={errores.fecha}>
                <div id="r-fecha" tabIndex={-1} className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 snap-x">
                  {listaDias.map(d => {
                    const f = fechaDesdeIso(d.fecha)
                    const sel = b.fecha === d.fecha
                    return (
                      <button type="button" key={d.fecha} disabled={d.cerrado} onClick={() => { set('fecha', d.fecha); set('hora', '') }}
                        className={`snap-start shrink-0 w-16 rounded-xl border py-2 text-center transition ${sel ? 'bg-[#7a1f2b] border-[#7a1f2b] text-white' : 'border-neutral-300 hover:border-[#7a1f2b]'} disabled:opacity-35 disabled:line-through`}>
                        <span className="block text-xs capitalize">{fmtCorto.format(f).split(' ')[0]}</span>
                        <span className="block text-xl font-bold">{f.getDate()}</span>
                        <span className="block text-xs">{fmtMes.format(f)}</span>
                      </button>
                    )
                  })}
                </div>
              </Campo>

              <Campo id="r-personas" label="Personas" error={errores.personas}>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Una persona menos" className="h-11 w-11 rounded-full border border-neutral-300 text-xl" onClick={() => set('personas', Math.max(1, b.personas - 1))}>−</button>
                  <input id="r-personas" inputMode="numeric" className={inputCls + ' !w-20 text-center'} value={b.personas} onChange={e => set('personas', Number(e.target.value.replace(/\D/g, '')) || 0)} aria-invalid={!!errores.personas} />
                  <button type="button" aria-label="Una persona más" className="h-11 w-11 rounded-full border border-neutral-300 text-xl" onClick={() => set('personas', Math.min(CONFIG.maxPersonas, b.personas + 1))}>+</button>
                </div>
              </Campo>

              <Campo id="r-hora" label="Hora" error={errores.hora} hint={b.fecha ? undefined : 'Elige primero el día.'}>
                <div id="r-hora" tabIndex={-1} className="space-y-3">
                  {Object.entries(CONFIG.franjas).map(([franja, horas]) => (
                    <div key={franja}>
                      <p className="text-sm text-neutral-500 mb-1.5">{franja}</p>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {horas.map(h => {
                          const quedan = b.fecha ? libres(state.reservas, b.fecha, h) : CONFIG.aforoPorFranja
                          const no = !b.fecha || horaPasada(b.fecha, h, ahora) || quedan < b.personas
                          const sel = b.hora === h
                          return (
                            <button type="button" key={h} disabled={no} onClick={() => set('hora', h)}
                              className={`rounded-lg border py-2 transition ${sel ? 'bg-[#7a1f2b] border-[#7a1f2b] text-white' : 'border-neutral-300 hover:border-[#7a1f2b]'} disabled:opacity-35`}>
                              <span className="block font-semibold">{h}</span>
                              <span className="block text-xs">{b.fecha ? (quedan > 0 ? plural(quedan, 'libre', 'libres') : 'Completo') : '—'}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </Campo>

              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="r-nombre" label="Nombre" error={errores.nombre}>
                  <input id="r-nombre" className={inputCls} value={b.nombre} onChange={e => set('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" />
                </Campo>
                <Campo id="r-telefono" label="Teléfono" error={errores.telefono}>
                  <input id="r-telefono" type="tel" className={inputCls} value={b.telefono} onChange={e => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" />
                </Campo>
              </div>
              <Campo id="r-notas" label="Notas (opcional)" error={errores.notas} hint="Alergias, trona, terraza si se puede…">
                <input id="r-notas" className={inputCls} value={b.notas} onChange={e => set('notas', e.target.value)} maxLength={200} />
              </Campo>
              <button type="submit" className="w-full sm:w-auto rounded-lg bg-[#7a1f2b] px-6 py-3 font-semibold text-white hover:bg-[#651924]">Revisar reserva</button>
            </form>
          )}
        </section>

        <aside className="space-y-6 min-w-0">
          <MiReserva onCambio={setState} />
          <VistaLocal reservas={state.reservas} dias={listaDias.filter(d => !d.cerrado).map(d => d.fecha)} />
        </aside>
      </main>
    </div>
  )
}

function MiReserva({ onCambio }: { onCambio: (s: ReturnType<typeof store.cargar>['state']) => void }) {
  const [cod, setCod] = useState('')
  const [tel, setTel] = useState('')
  const [encontrada, setEncontrada] = useState<Reserva | null>(null)
  const [msg, setMsg] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null)
  const [confirmar, setConfirmar] = useState(false)

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-xl font-bold" style={{ fontFamily: 'Fraunces, Georgia, serif' }}>Ya tengo reserva</h2>
      <form className="mt-3 grid grid-cols-2 gap-3" onSubmit={e => {
        e.preventDefault()
        const r = buscar(store.cargar().state, cod, tel)
        setEncontrada(r ?? null)
        setConfirmar(false)
        setMsg(r ? null : { tipo: 'error', texto: 'No encontramos una reserva con ese código y teléfono.' })
      }}>
        <input aria-label="Código" placeholder="TLE-0001" className={inputCls} value={cod} onChange={e => setCod(e.target.value)} />
        <input aria-label="Teléfono" placeholder="Teléfono" type="tel" className={inputCls} value={tel} onChange={e => setTel(e.target.value)} />
        <button className="col-span-2 rounded-lg border border-[#7a1f2b] py-2.5 font-semibold text-[#7a1f2b]">Buscar</button>
      </form>
      {msg && <div className="mt-3"><Aviso tipo={msg.tipo}>{msg.texto}</Aviso></div>}
      {encontrada && (
        <div className="mt-4 rounded-xl bg-[#f6ebe0] p-4">
          <p className="font-bold">{encontrada.codigo} · {encontrada.estado === 'confirmada' ? 'Confirmada' : 'Cancelada'}</p>
          <p className="first-letter:uppercase">{diaLargo(encontrada.fecha)}, {encontrada.hora} · {encontrada.personas} pers.</p>
          {encontrada.estado === 'confirmada' && (confirmar ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span>¿Seguro que quieres cancelarla?</span>
              <button className="rounded-lg bg-red-700 px-3 py-2 text-white font-semibold" onClick={() => {
                const r = store.operar(s => cancelar(s, cod, tel))
                if (r.ok) { onCambio(r.state); setEncontrada(r.result); setMsg({ tipo: 'ok', texto: 'Reserva cancelada. La mesa queda libre para otros.' }) }
                else setMsg({ tipo: 'error', texto: r.error })
                setConfirmar(false)
              }}>Sí, cancelar</button>
              <button className="rounded-lg border px-3 py-2" onClick={() => setConfirmar(false)}>No</button>
            </div>
          ) : (
            <button className="mt-3 text-red-700 font-semibold underline" onClick={() => setConfirmar(true)}>Cancelar reserva</button>
          ))}
        </div>
      )}
    </section>
  )
}

function VistaLocal({ reservas, dias }: { reservas: Reserva[]; dias: string[] }) {
  const [dia, setDia] = useState(dias[0] ?? '')
  const delDia = reservas.filter(r => r.fecha === dia && r.estado === 'confirmada').sort((a, b) => a.hora.localeCompare(b.hora))
  return (
    <section className="rounded-2xl bg-[#2b1a14] text-[#fbf3ea] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold" style={{ fontFamily: 'Fraunces, Georgia, serif' }}>Vista del local</h2>
        <select aria-label="Día" className="rounded-lg bg-white/10 px-2 py-1.5 text-sm" value={dia} onChange={e => setDia(e.target.value)}>
          {dias.map(d => <option key={d} value={d} className="text-black">{diaLargo(d).replace(/^./, c => c.toUpperCase())}</option>)}
        </select>
      </div>
      <div className="mt-4 space-y-1.5">
        {Object.values(CONFIG.franjas).flat().map(h => {
          const o = ocupadas(reservas, dia, h)
          return (
            <div key={h} className="grid grid-cols-[3rem_1fr_3.5rem] items-center gap-2 text-sm">
              <span>{h}</span>
              <span className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <span className="block h-full rounded-full bg-[#f3c9a8]" style={{ width: `${(o / CONFIG.aforoPorFranja) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{o}/{CONFIG.aforoPorFranja}</span>
            </div>
          )
        })}
      </div>
      <ul className="mt-4 divide-y divide-white/10 text-sm">
        {delDia.length === 0 && <li className="py-2 text-white/60">Sin reservas este día. Prueba «Cargar ejemplo».</li>}
        {delDia.map(r => (
          <li key={r.codigo} className="py-2 grid grid-cols-[3rem_1fr_auto] gap-2">
            <span>{r.hora}</span>
            <span className="min-w-0 truncate">{r.nombre}{r.notas ? ` · ${r.notas}` : ''}</span>
            <span className="whitespace-nowrap">{r.personas} p. · {r.codigo}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
