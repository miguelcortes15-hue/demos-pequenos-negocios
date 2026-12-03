import { useEffect, useState } from 'react'

/**
 * Almacén en localStorage con una sola clave por demo.
 * - Cada operación lee el estado fresco, lo transforma y lo escribe de una vez:
 *   nunca queda un cambio a medias.
 * - Antes de escribir guarda la versión anterior como respaldo y, si la clave
 *   principal está corrupta, la restaura al cargar.
 * - Un rechazo o un fallo de escritura dejan el estado guardado intacto.
 */

export type Resultado<T, R> = { ok: true; state: T; result: R } | { ok: false; error: string }

let simularFallo = false
export const setSimularFallo = (v: boolean) => {
  simularFallo = v
}
export const getSimularFallo = () => simularFallo

export const MENSAJE_FALLO = 'No pudimos guardar en este navegador. Lo que escribiste sigue aquí; prueba otra vez.'

export function crearStore<T>(clave: string, vacio: () => T, esValido: (x: unknown) => x is T) {
  const claveRespaldo = clave + '.respaldo'

  const parse = (raw: string | null): T | null => {
    if (!raw) return null
    try {
      const v: unknown = JSON.parse(raw)
      return esValido(v) ? v : null
    } catch {
      return null
    }
  }

  function cargar(): { state: T; restaurado: boolean } {
    let raw: string | null = null
    let respaldo: string | null = null
    try {
      raw = localStorage.getItem(clave)
      respaldo = localStorage.getItem(claveRespaldo)
    } catch {
      return { state: vacio(), restaurado: false }
    }
    const principal = parse(raw)
    if (principal) return { state: principal, restaurado: false }
    const deRespaldo = parse(respaldo)
    if (deRespaldo) return { state: deRespaldo, restaurado: raw !== null }
    return { state: vacio(), restaurado: false }
  }

  function guardar(next: T): { ok: true } | { ok: false; error: string } {
    try {
      if (simularFallo) throw new Error('fallo simulado')
      const actual = localStorage.getItem(clave)
      if (actual && parse(actual)) localStorage.setItem(claveRespaldo, actual)
      localStorage.setItem(clave, JSON.stringify(next))
      return { ok: true }
    } catch {
      return { ok: false, error: MENSAJE_FALLO }
    }
  }

  /** Lee el estado guardado, aplica la operación y la guarda en una sola escritura. */
  function operar<R>(fn: (s: T) => Resultado<T, R>): Resultado<T, R> {
    const { state } = cargar()
    const res = fn(structuredClone(state))
    if (!res.ok) return res
    const g = guardar(res.state)
    if (!g.ok) return g
    return res
  }

  return { clave, cargar, guardar, operar }
}

export type Store<T> = ReturnType<typeof crearStore<T>>

/** Estado de React sincronizado con el almacén y con otras pestañas abiertas. */
export function useStore<T>(store: Store<T>) {
  const [inicial] = useState(() => store.cargar())
  const [state, setState] = useState<T>(inicial.state)
  useEffect(() => {
    const h = (e: StorageEvent) => {
      if (e.key === store.clave) setState(store.cargar().state)
    }
    window.addEventListener('storage', h)
    return () => window.removeEventListener('storage', h)
  }, [store])
  return { state, setState, restaurado: inicial.restaurado, recargar: () => setState(store.cargar().state) }
}

export const soloDigitos = (s: string) => s.replace(/\D/g, '')
export const nuevoIdOperacion = () => Math.random().toString(36).slice(2) + Date.now().toString(36)
export const codigo = (prefijo: string, n: number) => `${prefijo}-${String(n).padStart(4, '0')}`

export function isoFecha(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fechaDesdeIso(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const fmtDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
export const diaLargo = (iso: string) => fmtDia.format(fechaDesdeIso(iso))

const fmtEur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
export const euros = (centimos: number) => fmtEur.format(centimos / 100)

/** "09:30" → 570 */
export const aMinutos = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return a * 60 + b
}
/** 570 → "09:30" */
export const aHora = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Próximos días a partir de hoy, marcando los cerrados. */
export function proximosDias(hoy: Date, cuantos: number, cerrados: number[]) {
  return Array.from({ length: cuantos }, (_, i) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i)
    return { fecha: isoFecha(d), cerrado: cerrados.includes(d.getDay()) }
  })
}

/** Minutos transcurridos hoy, o -1 si la fecha no es hoy (para descartar horas pasadas). */
export const minutosAhoraSiHoy = (fecha: string, ahora: Date) =>
  fecha === isoFecha(ahora) ? ahora.getHours() * 60 + ahora.getMinutes() : -1
