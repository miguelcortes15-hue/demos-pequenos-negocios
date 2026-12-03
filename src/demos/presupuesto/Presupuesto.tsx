import { useState } from 'react'
import { crearStore, euros, MENSAJE_FALLO, nuevoIdOperacion, useStore } from '../../lib/store'
import { Aviso, Campo, Copiar, DemoBar, inputCls, useIrAlCambiar } from '../../ui'
import {
  calcular, cambiarEstado, crearSolicitud, datosEjemplo, esEstado, leerSuperficie, TARIFAS, vacio, validarContacto,
  type Calculo, type Contacto, type Entrada, type ErroresContacto, type Solicitud,
} from './logic'

const store = crearStore('demo.presupuesto.v1', vacio, esEstado)
const AZUL = '#2238b8'
const titulo = { fontFamily: 'Archivo, Inter, sans-serif', fontWeight: 800 } as const
const ENTRADA0: Entrada = { trabajoId: 'paredes', superficie: '45', estadoId: 'bueno', cambioColor: false, pinturaCliente: false }
const CONTACTO0: Contacto = { nombre: '', telefono: '', email: '', cp: '' }
const ESTADOS_SOL: Record<Solicitud['estado'], string> = { nueva: 'Nueva', contactada: 'Contactada', aceptada: 'Aceptada', descartada: 'Descartada' }

export default function Presupuesto() {
  const { state, setState, restaurado } = useStore(store)
  const [entrada, setEntrada] = useState<Entrada>(ENTRADA0)
  const [contacto, setContacto] = useState<Contacto>(CONTACTO0)
  const [errores, setErrores] = useState<ErroresContacto & { superficie?: string }>({})
  const [paso, setPaso] = useState<'form' | 'revisar' | 'guardando' | 'hecho'>('form')
  const [op, setOp] = useState('')
  const [fallo, setFallo] = useState('')
  const [enviada, setEnviada] = useState<Solicitud | null>(null)
  const calc = calcular(entrada)
  useIrAlCambiar(paso, 'flujo')
  const errSup = entrada.superficie ? leerSuperficie(entrada.superficie).error : undefined

  const setE = <K extends keyof Entrada>(k: K, v: Entrada[K]) => setEntrada(x => ({ ...x, [k]: v }))
  const setC = <K extends keyof Contacto>(k: K, v: string) => { setContacto(x => ({ ...x, [k]: v })); setErrores(e => ({ ...e, [k]: undefined })) }

  const revisar = () => {
    const e: typeof errores = { ...validarContacto(contacto) }
    const s = leerSuperficie(entrada.superficie).error
    if (s) e.superficie = s
    setErrores(e)
    if (Object.keys(e).length) { document.getElementById('p-' + Object.keys(e)[0])?.focus(); return }
    setOp(nuevoIdOperacion()); setFallo(''); setPaso('revisar')
  }

  const confirmar = () => {
    setPaso('guardando')
    const r = store.operar(s => crearSolicitud(s, entrada, contacto, new Date(), op))
    if (r.ok) { setState(r.state); setEnviada(r.result); setPaso('hecho') }
    else { setFallo(r.error); setPaso(r.error === MENSAJE_FALLO ? 'revisar' : 'form') }
  }

  return (
    <div className="min-h-full bg-white text-neutral-900" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <DemoBar
        negocio={TARIFAS.negocio}
        onEjemplo={() => { const s = datosEjemplo(new Date()); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
        onBorrar={() => { const s = vacio(); if (store.guardar(s).ok) setState(s); else setFallo(MENSAJE_FALLO) }}
      />
      <header className="bg-[#ffd23f]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] items-end">
          <div>
            <p className="font-bold" style={{ color: AZUL }}>{TARIFAS.negocio} · Pintura y reformas</p>
            <h1 className="text-4xl sm:text-5xl leading-[1.05] tracking-tight mt-1" style={titulo}>Calcula cuánto cuesta pintar</h1>
            <p className="mt-3 max-w-xl">Precio orientativo al momento, con IVA. Si te encaja, nos lo envías y te llamamos para cerrar fecha.</p>
          </div>
          <svg viewBox="0 0 220 110" className="hidden md:block w-64" aria-hidden>
            <rect x="0" y="10" width="150" height="100" fill="#fff" />
            <rect x="0" y="10" width={Math.min(150, (calc?.superficie ?? 0) * 0.6 + 20)} height="100" fill={AZUL} style={{ transition: 'width .4s' }} />
            <rect x="150" y="40" width="58" height="20" rx="5" fill="#111" />
            <rect x="174" y="60" width="10" height="50" fill="#111" />
            <rect x="146" y="26" width="66" height="16" rx="4" fill={AZUL} />
          </svg>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-8 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section id="flujo" className="min-w-0 scroll-mt-4">
          {restaurado && <div className="mb-4"><Aviso tipo="info">Recuperamos tus datos desde la copia de seguridad del navegador.</Aviso></div>}
          {fallo && paso === 'form' && <div className="mb-4"><Aviso tipo="error">{fallo}</Aviso></div>}

          {paso === 'hecho' && enviada ? (
            <div className="rounded-2xl border-2 p-6 sm:p-8" style={{ borderColor: AZUL }}>
              <p className="font-bold" style={{ color: AZUL }}>Solicitud enviada</p>
              <p className="text-5xl font-black tracking-tight my-2 select-all" style={titulo}>{enviada.codigo}</p>
              <p>Te llamamos al {enviada.contacto.telefono} en 24 horas laborables. Guardamos el precio que viste: {euros(enviada.instantanea.total)} con IVA.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Copiar texto={enviada.codigo} />
                <button className="rounded-lg px-4 py-2 font-semibold text-white" style={{ background: AZUL }} onClick={() => setPaso('form')}>Calcular otro trabajo</button>
              </div>
            </div>
          ) : paso === 'revisar' || paso === 'guardando' ? (
            <div>
              <h2 className="text-2xl" style={titulo}>Revisa antes de enviar</h2>
              <dl className="mt-4 divide-y border-y">
                {[
                  ['Trabajo', calc?.trabajo ?? ''],
                  ['Superficie', `${calc?.superficie} m²`],
                  ['Estado', TARIFAS.estados.find(s => s.id === entrada.estadoId)?.nombre ?? ''],
                  ['Cambio de color', entrada.cambioColor ? 'Sí' : 'No'],
                  ['Pintura', entrada.pinturaCliente ? 'La pongo yo' : 'Incluida'],
                  ['Nombre', contacto.nombre],
                  ['Teléfono', contacto.telefono],
                  ['Email', contacto.email || '—'],
                  ['Código postal', contacto.cp],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-neutral-500">{k}</dt><dd className="font-medium text-right break-words min-w-0">{v}</dd></div>
                ))}
              </dl>
              {fallo && <div className="mt-5"><Aviso tipo="error">{fallo}</Aviso></div>}
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="rounded-lg border border-neutral-300 px-4 py-3 font-semibold" disabled={paso === 'guardando'} onClick={() => setPaso('form')}>Volver y cambiar</button>
                <button className="rounded-lg px-5 py-3 font-semibold text-white disabled:opacity-60" style={{ background: AZUL }} disabled={paso === 'guardando'} onClick={confirmar}>
                  {paso === 'guardando' ? 'Enviando…' : `Enviar solicitud · ${calc ? euros(calc.total) : ''}`}
                </button>
              </div>
            </div>
          ) : (
            <form noValidate onSubmit={e => { e.preventDefault(); revisar() }} className="space-y-7">
              <fieldset>
                <legend className="font-semibold mb-2">¿Qué hay que pintar?</legend>
                <div className="grid grid-cols-2 gap-2">
                  {TARIFAS.trabajos.map(t => (
                    <label key={t.id} className={`cursor-pointer rounded-xl border-2 p-3 ${entrada.trabajoId === t.id ? 'bg-[#eef1ff]' : 'border-neutral-200'}`} style={entrada.trabajoId === t.id ? { borderColor: AZUL } : undefined}>
                      <input type="radio" name="trabajo" className="sr-only" checked={entrada.trabajoId === t.id} onChange={() => setE('trabajoId', t.id)} />
                      <span className="block font-semibold">{t.nombre}</span>
                      <span className="text-sm text-neutral-600">desde {euros(t.precioM2)}/m²</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <Campo id="p-superficie" label="Metros cuadrados a pintar" error={errores.superficie ?? errSup} hint="Una habitación de 12 m² de suelo tiene unos 35 m² de paredes.">
                <div className="relative max-w-[12rem]">
                  <input id="p-superficie" inputMode="numeric" className={inputCls + ' pr-12'} value={entrada.superficie} onChange={e => { setE('superficie', e.target.value); setErrores(x => ({ ...x, superficie: undefined })) }} aria-invalid={!!(errores.superficie ?? errSup)} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500">m²</span>
                </div>
              </Campo>

              <fieldset>
                <legend className="font-semibold mb-2">¿Cómo están las paredes?</legend>
                <div className="grid sm:grid-cols-3 gap-2">
                  {TARIFAS.estados.map(s => (
                    <label key={s.id} className={`cursor-pointer rounded-xl border-2 p-3 ${entrada.estadoId === s.id ? 'bg-[#eef1ff]' : 'border-neutral-200'}`} style={entrada.estadoId === s.id ? { borderColor: AZUL } : undefined}>
                      <input type="radio" name="estado" className="sr-only" checked={entrada.estadoId === s.id} onChange={() => setE('estadoId', s.id)} />
                      <span className="block font-semibold">{s.nombre}</span>
                      <span className="text-sm text-neutral-600">{s.detalle}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="space-y-2">
                <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={entrada.cambioColor} onChange={e => setE('cambioColor', e.target.checked)} /> Cambio a un color muy distinto (más manos)</label>
                <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={entrada.pinturaCliente} onChange={e => setE('pinturaCliente', e.target.checked)} /> La pintura la pongo yo</label>
              </div>

              <div className="border-t pt-6">
                <h2 className="text-xl mb-4" style={titulo}>¿A quién llamamos?</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Campo id="p-nombre" label="Nombre" error={errores.nombre}><input id="p-nombre" className={inputCls} value={contacto.nombre} onChange={e => setC('nombre', e.target.value)} aria-invalid={!!errores.nombre} autoComplete="name" /></Campo>
                  <Campo id="p-telefono" label="Teléfono" error={errores.telefono}><input id="p-telefono" type="tel" className={inputCls} value={contacto.telefono} onChange={e => setC('telefono', e.target.value)} aria-invalid={!!errores.telefono} autoComplete="tel" /></Campo>
                  <Campo id="p-email" label="Email (opcional)" error={errores.email}><input id="p-email" type="email" className={inputCls} value={contacto.email} onChange={e => setC('email', e.target.value)} aria-invalid={!!errores.email} autoComplete="email" /></Campo>
                  <Campo id="p-cp" label="Código postal" error={errores.cp}><input id="p-cp" inputMode="numeric" className={inputCls} value={contacto.cp} onChange={e => setC('cp', e.target.value)} aria-invalid={!!errores.cp} autoComplete="postal-code" /></Campo>
                </div>
              </div>
              <button className="w-full sm:w-auto rounded-lg px-6 py-3 font-semibold text-white" style={{ background: AZUL }}>Revisar y enviar</button>
              <div className="lg:hidden sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 text-white flex items-center justify-between gap-3" style={{ background: AZUL, paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                <span className="text-sm text-white/80">{calc ? `${calc.superficie} m² · IVA incluido` : 'Indica los m²'}</span>
                <span className="text-2xl tabular-nums" style={titulo}>{calc ? euros(calc.total) : '—'}</span>
              </div>
            </form>
          )}
        </section>

        <aside className="min-w-0 lg:sticky lg:top-4 self-start">
          <Resultado calc={calc} />
        </aside>
      </main>

      <Recibidas solicitudes={state.solicitudes} onCambio={(cod, e) => {
        const r = store.operar(s => cambiarEstado(s, cod, e))
        if (r.ok) setState(r.state); else setFallo(r.error)
      }} />
    </div>
  )
}

function Resultado({ calc }: { calc: Calculo | null }) {
  return (
    <div className="rounded-2xl text-white p-6" style={{ background: AZUL }}>
      <p className="font-semibold text-white/80">Precio orientativo</p>
      {calc ? (
        <>
          <p className="text-5xl sm:text-6xl tracking-tight my-1 tabular-nums" style={titulo}>{euros(calc.total)}</p>
          <p className="text-white/80">IVA incluido · {calc.superficie} m² de {calc.trabajo.toLowerCase()}</p>
          <dl className="mt-5 space-y-1.5 text-sm border-t border-white/25 pt-4">
            {calc.lineas.map(l => <div key={l.texto} className="flex justify-between gap-3"><dt>{l.texto}</dt><dd className="whitespace-nowrap">{l.valor}</dd></div>)}
            <div className="flex justify-between gap-3 border-t border-white/25 pt-1.5"><dt>{euros(calc.precioFinalM2)}/m² × {calc.superficie} m²</dt><dd className="whitespace-nowrap">{euros(calc.subtotal)}</dd></div>
            {calc.aplicaMinimo && <div className="flex justify-between gap-3 text-[#ffd23f]"><dt>Mínimo por trabajo</dt><dd className="whitespace-nowrap">{euros(calc.minimo)}</dd></div>}
            <div className="flex justify-between gap-3"><dt>IVA {TARIFAS.iva} %</dt><dd className="whitespace-nowrap">{euros(calc.iva)}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-white/75">El precio final se confirma tras ver la obra. Tarifas de ejemplo.</p>
        </>
      ) : (
        <p className="mt-3 text-lg">Indica los metros cuadrados para ver el precio.</p>
      )}
    </div>
  )
}

function Recibidas({ solicitudes, onCambio }: { solicitudes: Solicitud[]; onCambio: (cod: string, e: Solicitud['estado']) => void }) {
  return (
    <section className="bg-neutral-100 border-t">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <h2 className="text-2xl" style={titulo}>Solicitudes recibidas</h2>
        <p className="text-neutral-600">Vista de la empresa. El importe es el que vio el cliente al enviar, aunque las tarifas cambien después.</p>
        {solicitudes.length === 0 ? (
          <p className="mt-4 text-neutral-500">Todavía no hay solicitudes. Envía una o usa «Cargar ejemplo».</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm bg-white rounded-xl overflow-hidden">
              <thead className="text-left text-neutral-500 bg-neutral-50">
                <tr><th className="p-3">Código</th><th className="p-3">Cliente</th><th className="p-3">Trabajo</th><th className="p-3 text-right">m²</th><th className="p-3 text-right">Total</th><th className="p-3">Estado</th></tr>
              </thead>
              <tbody className="divide-y">
                {solicitudes.map(s => (
                  <tr key={s.codigo}>
                    <td className="p-3 font-semibold whitespace-nowrap">{s.codigo}</td>
                    <td className="p-3">{s.contacto.nombre}<span className="block text-neutral-500 whitespace-nowrap">{s.contacto.telefono} · {s.contacto.cp}</span></td>
                    <td className="p-3">{s.instantanea.trabajo}{s.instantanea.aplicaMinimo && <span className="block text-neutral-500">Mínimo aplicado</span>}</td>
                    <td className="p-3 text-right tabular-nums">{s.instantanea.superficie}</td>
                    <td className="p-3 text-right tabular-nums font-semibold whitespace-nowrap">{euros(s.instantanea.total)}</td>
                    <td className="p-3">
                      <select aria-label={`Estado de ${s.codigo}`} className="rounded-md border px-2 py-1" value={s.estado} onChange={e => onCambio(s.codigo, e.target.value as Solicitud['estado'])}>
                        {Object.entries(ESTADOS_SOL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}
