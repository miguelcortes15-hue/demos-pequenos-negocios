import { useState } from 'react'
import { crearStore, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, plural } from '../../ui'
import {
  buscar, cambiarGrupo, datosEjemplo, esEstado, fila, grupo, inscribir, libres, NOMBRE_ESTADO, ocupadas, ocupaPlaza, posicion,
  TALLER, transicionar, TRANSICIONES, vacio, validar,
  type Borrador, type EstadoEspera, type EstadoInscripcion, type Errores, type Inscripcion,
} from './logic'

const store = crearStore('demo.espera.v1', vacio, esEstado)
const BARRO = '#9a4a28'
const serif = { fontFamily: '"Instrument Serif", Georgia, serif', fontWeight: 400 } as const

function Puntos({ total, llenos }: { total: number; llenos: number }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="h-3.5 w-3.5 rounded-full border-2" style={{ borderColor: BARRO, background: i < llenos ? BARRO : 'transparent' }} />
      ))}
    </span>
  )
}

export default function Espera() {
  const { state, setState, restaurado } = useStore(store)
  const [b, setB] = useState<Borrador>({ grupoId: '', nombre: '', telefono: '' })
  const [errores, setErrores] = useState<Errores>({})
  const [fallo, setFallo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [hecha, setHecha] = useState<Inscripcion | null>(null)
  const [op, setOp] = useState(nuevoIdOperacion)

  const set = <K extends keyof Borrador>(k: K, v: string) => { setB(x => ({ ...x, [k]: v })); setErrores(e => ({ ...e, [k]: undefined })) }

  const enviar = () => {
    const e = validar(state, b)
    setErrores(e)
    if (Object.keys(e).length) { document.getElementById('e-' + Object.keys(e)[0])?.focus(); return }
    setGuardando(true)
    const r = store.operar(s => inscribir(s, b, new Date(), op))
    setGuardando(false)
    if (r.ok) { setState(r.state); setHecha(r.result); setFallo(''); setOp(nuevoIdOperacion()) }
    else { setFallo(r.error); if (r.error !== MENSAJE_FALLO) { setState(store.cargar().state) } }
  }

  const guardarDemo = (s: EstadoEspera) => { if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }

  return (
    <div className="min-h-full bg-[#efe4d6] text-[#2a211c]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar negocio={TALLER.negocio} onEjemplo={() => guardarDemo(datosEjemplo(new Date()))} onBorrar={() => guardarDemo(vacio())} />
      <header className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-6">
        <p className="font-semibold" style={{ color: BARRO }}>{TALLER.negocio} · Cerámica</p>
        <h1 className="text-5xl sm:text-6xl leading-[1.02] tracking-tight mt-1" style={serif}>Los grupos están llenos.<br />Apúntate a la lista de espera.</h1>
        <p className="mt-3 max-w-xl">Cuando se libera una plaza, avisamos por orden de llegada. Siempre sabrás qué lugar ocupas.</p>
      </header>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {TALLER.grupos.map(g => {
          const o = ocupadas(state, g.id)
          const lleno = o >= g.cupo
          return (
            <button key={g.id} type="button" disabled={lleno} onClick={() => { set('grupoId', g.id); document.getElementById('e-nombre')?.focus() }}
              className={`text-left rounded-2xl p-4 border-2 transition ${b.grupoId === g.id ? 'bg-white' : 'bg-white/60 border-transparent hover:bg-white'} disabled:opacity-70 disabled:cursor-not-allowed`}
              style={b.grupoId === g.id ? { borderColor: BARRO } : undefined}>
              <span className="block text-2xl" style={serif}>{g.nombre}</span>
              <span className="block text-sm text-neutral-600">{g.horario}</span>
              <span className="mt-3 flex items-center justify-between gap-2">
                <Puntos total={g.cupo} llenos={o} />
                <span className="text-sm font-semibold whitespace-nowrap" style={{ color: lleno ? '#7f1d1d' : BARRO }}>{lleno ? 'Lista completa' : plural(g.cupo - o, 'hueco', 'huecos')}</span>
              </span>
            </button>
          )
        })}
      </section>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 sm:p-7 min-w-0">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}
          {hecha ? (
            <div>
              <p className="font-semibold" style={{ color: BARRO }}>Estás en la lista de {grupo(hecha.grupoId)?.nombre}</p>
              <p className="text-7xl my-2" style={serif}>{posicion(state, hecha.codigo) ?? '—'}.º</p>
              <p>lugar en la fila. Tu código es <b className="select-all">{hecha.codigo}</b>: con él y tu teléfono puedes ver tu lugar, cambiar de grupo o salir de la lista.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Copiar texto={hecha.codigo} />
                <button className="rounded-lg px-4 py-2 font-semibold text-white" style={{ background: BARRO }} onClick={() => { setHecha(null); setB(x => ({ ...x, grupoId: '' })) }}>Apuntarme a otro grupo</button>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={e => { e.preventDefault(); enviar() }} className="space-y-5">
              <h2 className="text-3xl" style={serif}>Apuntarme</h2>
              <Campo id="e-grupoId" label="Grupo" error={errores.grupoId}>
                <select id="e-grupoId" className={inputCls} value={b.grupoId} onChange={e => set('grupoId', e.target.value)} aria-invalid={!!errores.grupoId}>
                  <option value="">Elige un grupo</option>
                  {TALLER.grupos.map(g => <option key={g.id} value={g.id} disabled={libres(state, g.id) <= 0}>{g.nombre} · {g.horario}{libres(state, g.id) <= 0 ? ' (completa)' : ''}</option>)}
                </select>
              </Campo>
              {b.grupoId && libres(state, b.grupoId) > 0 && <p className="text-sm">Entrarías en el <b>{ocupadas(state, b.grupoId) + 1}.º lugar</b> de la fila.</p>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo id="e-nombre" label="Nombre" error={errores.nombre}><input id="e-nombre" className={inputCls} value={b.nombre} onChange={e => set('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" /></Campo>
                <Campo id="e-telefono" label="Teléfono" error={errores.telefono}><input id="e-telefono" type="tel" className={inputCls} value={b.telefono} onChange={e => set('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" /></Campo>
              </div>
              <button disabled={guardando} className="w-full sm:w-auto rounded-lg px-6 py-3 font-semibold text-white disabled:opacity-60" style={{ background: BARRO }}>{guardando ? 'Guardando…' : 'Apuntarme a la lista'}</button>
            </form>
          )}
        </section>
        <MiLugar state={state} onCambio={setState} />
      </main>

      <VistaTaller state={state} onAccion={(cod, d) => {
        const r = store.operar(s => transicionar(s, cod, d))
        if (r.ok) { setState(r.state); setFallo('') } else setFallo(r.error)
      }} />
    </div>
  )
}

function MiLugar({ state, onCambio }: { state: EstadoEspera; onCambio: (s: EstadoEspera) => void }) {
  const [cod, setCod] = useState('')
  const [tel, setTel] = useState('')
  const [vista, setVista] = useState<Inscripcion | null>(null)
  const [destino, setDestino] = useState('')
  const [modo, setModo] = useState<'ver' | 'elegir' | 'revisar' | 'salir'>('ver')
  const [msg, setMsg] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null)

  const actual = vista ? state.inscripciones.find(i => i.codigo === vista.codigo) ?? vista : null
  const pos = actual ? posicion(state, actual.codigo) : null
  const cargar = () => { const r = buscar(store.cargar().state, cod, tel); setVista(r ?? null); setModo('ver'); setMsg(r ? null : { tipo: 'error', texto: 'No encontramos ese código con ese teléfono.' }) }

  const confirmarCambio = () => {
    if (!vista) return
    const r = store.operar(s => cambiarGrupo(s, cod, tel, destino, vista.version, new Date()))
    if (r.ok) { onCambio(r.state); setVista(r.result); setModo('ver'); setMsg({ tipo: 'ok', texto: `Listo: ahora estás en ${grupo(destino)?.nombre}.` }) }
    else { const fresco = store.cargar().state; onCambio(fresco); setVista(buscar(fresco, cod, tel) ?? null); setModo('ver'); setMsg({ tipo: 'error', texto: r.error }) }
  }

  return (
    <section className="rounded-2xl bg-[#2a211c] text-[#f6ede2] p-5 sm:p-7 min-w-0">
      <h2 className="text-3xl" style={serif}>Mi lugar en la fila</h2>
      <form className="mt-4 grid grid-cols-2 gap-3" onSubmit={e => { e.preventDefault(); cargar() }}>
        <input aria-label="Código" placeholder="TB-0001" className={inputCls} value={cod} onChange={e => setCod(e.target.value)} />
        <input aria-label="Teléfono" placeholder="Teléfono" type="tel" className={inputCls} value={tel} onChange={e => setTel(e.target.value)} />
        <button className="col-span-2 rounded-lg bg-[#f6ede2] text-[#2a211c] py-2.5 font-semibold">Ver mi lugar</button>
      </form>
      {msg && <div className="mt-4 text-[#2a211c]"><Aviso tipo={msg.tipo}>{msg.texto}</Aviso></div>}
      {actual && (
        <div className="mt-5">
          <p className="text-white/70">{actual.codigo} · {grupo(actual.grupoId)?.nombre} · {NOMBRE_ESTADO[actual.estado]}</p>
          {pos ? <p className="text-6xl my-1" style={serif}>{pos}.º <span className="text-2xl">de {ocupadas(state, actual.grupoId)}</span></p> : <p className="my-2">Ya no estás en la fila.</p>}
          {actual.estado === 'plaza_ofrecida' && <p className="text-[#ffcf9e]">¡Te hemos ofrecido plaza! Te llamaremos para confirmarla.</p>}

          {ocupaPlaza(actual) && modo === 'ver' && (
            <div className="mt-4 flex flex-wrap gap-3">
              <button className="rounded-lg bg-white/10 px-4 py-2 font-semibold" onClick={() => { setDestino(''); setModo('elegir'); setMsg(null) }}>Cambiar de grupo</button>
              <button className="rounded-lg bg-white/10 px-4 py-2 font-semibold" onClick={() => setModo('salir')}>Salir de la lista</button>
            </div>
          )}
          {modo === 'salir' && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <span>¿Salir de la lista? Perderás tu lugar.</span>
              <button className="rounded-lg bg-red-700 px-4 py-2 font-semibold" onClick={() => {
                const r = store.operar(s => transicionar(s, actual.codigo, 'cancelada'))
                if (r.ok) { onCambio(r.state); setVista(r.result); setMsg({ tipo: 'ok', texto: 'Has salido de la lista.' }) } else setMsg({ tipo: 'error', texto: r.error })
                setModo('ver')
              }}>Sí, salir</button>
              <button className="rounded-lg bg-white/10 px-4 py-2" onClick={() => setModo('ver')}>No</button>
            </div>
          )}
          {modo === 'elegir' && (
            <div className="mt-4 space-y-2">
              {TALLER.grupos.filter(g => g.id !== actual.grupoId).map(g => {
                const l = libres(state, g.id)
                return (
                  <label key={g.id} className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ${l > 0 ? 'bg-white/10 cursor-pointer' : 'bg-white/5 opacity-50'}`}>
                    <span><input type="radio" name="destino" className="mr-2" disabled={l <= 0} checked={destino === g.id} onChange={() => setDestino(g.id)} />{g.nombre} <span className="text-white/60 text-sm">{g.horario}</span></span>
                    <span className="text-sm whitespace-nowrap">{l > 0 ? plural(l, 'hueco', 'huecos') : 'Completa'}</span>
                  </label>
                )
              })}
              <div className="flex gap-3 pt-2">
                <button className="rounded-lg bg-white/10 px-4 py-2" onClick={() => setModo('ver')}>Cancelar</button>
                <button disabled={!destino} className="rounded-lg bg-[#f6ede2] text-[#2a211c] px-4 py-2 font-semibold disabled:opacity-40" onClick={() => setModo('revisar')}>Revisar cambio</button>
              </div>
            </div>
          )}
          {modo === 'revisar' && destino && (
            <div className="mt-4 rounded-xl bg-white/10 p-4">
              <p className="font-semibold mb-3">Revisa el cambio</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-black/20 p-3"><p className="text-white/60">Antes</p><p className="text-lg">{grupo(actual.grupoId)?.nombre}</p><p>Lugar {pos}.º</p></div>
                <div className="rounded-lg bg-[#f6ede2] text-[#2a211c] p-3"><p className="opacity-60">Después</p><p className="text-lg">{grupo(destino)?.nombre}</p><p>Lugar {ocupadas(state, destino) + 1}.º</p></div>
              </div>
              <p className="mt-3 text-sm text-white/75">Dejas tu lugar actual y entras al final de la otra fila. Si mientras tanto se llena, no cambia nada y conservas tu plaza.</p>
              <div className="flex gap-3 pt-3">
                <button className="rounded-lg bg-white/10 px-4 py-2" onClick={() => setModo('elegir')}>Volver</button>
                <button className="rounded-lg bg-[#f6ede2] text-[#2a211c] px-4 py-2 font-semibold" onClick={confirmarCambio}>Confirmar cambio</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

const ACCION: Partial<Record<EstadoInscripcion, string>> = { plaza_ofrecida: 'Ofrecer plaza', inscrita: 'Inscribir', en_espera: 'Volver a la fila', cancelada: 'Dar de baja' }

function VistaTaller({ state, onAccion }: { state: EstadoEspera; onAccion: (cod: string, d: EstadoInscripcion) => void }) {
  const inscritas = state.inscripciones.filter(i => i.estado === 'inscrita')
  return (
    <section className="bg-[#e3d4c1]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <h2 className="text-3xl" style={serif}>Vista del taller</h2>
        <p className="text-neutral-700">Filas por grupo, en orden de llegada. Las acciones solo permiten pasos válidos.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {TALLER.grupos.map(g => {
            const f = fila(state, g.id)
            return (
              <div key={g.id} className="rounded-2xl bg-white p-4 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-2xl" style={serif}>{g.nombre}</h3>
                  <span className="text-sm whitespace-nowrap">{f.length}/{g.cupo}</span>
                </div>
                {f.length === 0 && <p className="mt-2 text-sm text-neutral-500">Nadie en espera.</p>}
                <ol className="mt-2 divide-y">
                  {f.map((i, n) => (
                    <li key={i.codigo} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="w-6 font-semibold">{n + 1}</span>
                      <span className="flex-1 min-w-[8rem]">{i.nombre}<span className="block text-xs text-neutral-500">{i.codigo} · {i.telefono}</span></span>
                      {i.estado === 'plaza_ofrecida' && <span className="text-xs font-semibold rounded-full px-2 py-0.5 bg-amber-100 text-amber-900">Plaza ofrecida</span>}
                      <span className="flex flex-wrap gap-1">
                        {TRANSICIONES[i.estado].map(d => (
                          <button key={d} onClick={() => onAccion(i.codigo, d)} className={`rounded-md px-2 py-1 text-xs font-semibold border ${d === 'cancelada' ? 'text-red-700 border-red-200' : 'border-neutral-300'}`}>{ACCION[d]}</button>
                        ))}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )
          })}
        </div>
        {inscritas.length > 0 && <p className="mt-4 text-sm text-neutral-700">Ya inscritas: {inscritas.map(i => `${i.nombre} (${grupo(i.grupoId)?.nombre})`).join(', ')}.</p>}
      </div>
    </section>
  )
}
