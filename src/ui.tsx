import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getSimularFallo, setSimularFallo } from './lib/store'

export function DemoBar({ negocio, onEjemplo, onBorrar }: { negocio: string; onEjemplo: () => void; onBorrar: () => void }) {
  const [confirmar, setConfirmar] = useState(false)
  const [fallo, setFallo] = useState(getSimularFallo())
  return (
    <div className="bg-neutral-900 text-neutral-100 text-[13px]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <a href="#" className="font-semibold hover:underline whitespace-nowrap">← Portfolio</a>
        <span className="text-neutral-400 flex-1 min-w-[14rem]">
          Demo: {negocio} es un negocio ficticio. Los datos se guardan solo en este navegador.
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={onEjemplo} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">Cargar ejemplo</button>
          {confirmar ? (
            <span className="flex items-center gap-2">
              ¿Borrar todo?
              <button onClick={() => { onBorrar(); setConfirmar(false) }} className="rounded-md bg-red-600 px-3 py-1.5 hover:bg-red-500">Sí, borrar</button>
              <button onClick={() => setConfirmar(false)} className="rounded-md bg-white/10 px-3 py-1.5">No</button>
            </span>
          ) : (
            <button onClick={() => setConfirmar(true)} className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20">Borrar todo</button>
          )}
          <label className="flex items-center gap-2 rounded-md bg-white/10 px-3 py-1.5 cursor-pointer" title="Para probar cómo responde la página si el navegador no deja guardar">
            <input type="checkbox" checked={fallo} onChange={e => { setSimularFallo(e.target.checked); setFallo(e.target.checked) }} />
            Simular fallo al guardar
          </label>
        </div>
      </div>
    </div>
  )
}

export function Campo({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block font-semibold mb-1.5">{label}</label>
      {children}
      {error ? (
        <p id={id + '-error'} role="alert" className="mt-1.5 text-sm font-medium text-red-700">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-sm opacity-70">{hint}</p>
      ) : null}
    </div>
  )
}

export function Aviso({ tipo, children }: { tipo: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const c = tipo === 'error' ? 'bg-red-50 text-red-900 border-red-300' : tipo === 'ok' ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-amber-50 text-amber-900 border-amber-300'
  return <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 ${c}`}>{children}</div>
}

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

/** Lleva la vista al inicio del bloque cuando cambia el paso del formulario. */
export function useIrAlCambiar(dep: unknown, id: string) {
  const primera = useRef(true)
  useEffect(() => {
    if (primera.current) { primera.current = false; return }
    const el = document.getElementById(id)
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [dep, id])
}

export const inputCls = 'w-full rounded-lg border border-current/25 bg-white px-3 py-2.5 text-base text-neutral-900 outline-none focus:border-current focus:ring-2 focus:ring-current/20 aria-[invalid=true]:border-red-600'

export function Copiar({ texto }: { texto: string }) {
  const [hecho, setHecho] = useState<'' | 'ok' | 'no'>('')
  return (
    <button
      type="button"
      className="rounded-lg border border-current/30 px-3 py-2 text-sm font-semibold hover:bg-black/5"
      onClick={async () => {
        try { await navigator.clipboard.writeText(texto); setHecho('ok') } catch { setHecho('no') }
      }}
    >
      {hecho === 'ok' ? 'Copiado' : hecho === 'no' ? 'Selecciónalo y cópialo' : 'Copiar código'}
    </button>
  )
}
