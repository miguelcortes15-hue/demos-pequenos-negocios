import { useEffect, useState } from 'react'
import Reservas from './demos/reservas/Reservas'
import Presupuesto from './demos/presupuesto/Presupuesto'
import Espera from './demos/espera/Espera'

const DEMOS = [
  {
    id: 'reservas',
    negocio: 'Taberna La Esquina',
    titulo: 'Reservas para un bar',
    texto: 'Día, hora y personas con control de aforo por franja, revisión antes de confirmar y código para consultar o cancelar.',
    color: '#7a1f2b',
    fondo: '#f6ebe0',
  },
  {
    id: 'presupuesto',
    negocio: 'Pinturas Alba',
    titulo: 'Presupuesto por m²',
    texto: 'Precio en vivo según superficie, tipo de trabajo y estado de la pared, con mínimo, IVA y desglose guardado al enviar.',
    color: '#2238b8',
    fondo: '#fff4c7',
  },
  {
    id: 'espera',
    negocio: 'Taller Barro',
    titulo: 'Lista de espera',
    texto: 'Cupos por grupo, lugar en la fila visible y cambio de grupo seguro: si no hay hueco, conservas tu plaza.',
    color: '#9a4a28',
    fondo: '#efe4d6',
  },
]

function Mini({ id, color }: { id: string; color: string }) {
  if (id === 'reservas')
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
        <rect x="14" y="44" width="92" height="8" rx="2" fill={color} />
        <rect x="24" y="52" width="6" height="22" fill={color} />
        <rect x="90" y="52" width="6" height="22" fill={color} />
        <path d="M44 44 l4 -22 h10 l4 22z" fill="#fff" stroke={color} strokeWidth="2" />
        <circle cx="78" cy="34" r="9" fill="#fff" stroke={color} strokeWidth="2" />
        <path d="M78 29 v5 l4 3" stroke={color} strokeWidth="2" fill="none" />
      </svg>
    )
  if (id === 'presupuesto')
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
        <rect x="10" y="10" width="70" height="60" fill="#fff" stroke="#1f2328" strokeWidth="2" />
        <rect x="10" y="10" width="44" height="60" fill={color} />
        <rect x="76" y="30" width="30" height="12" rx="3" fill="#1f2328" />
        <rect x="88" y="42" width="6" height="28" fill="#1f2328" />
        <rect x="74" y="22" width="34" height="10" rx="2" fill={color} />
      </svg>
    )
  return (
    <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
      {[0, 1, 2, 3].map(i => (
        <g key={i} transform={`translate(${14 + i * 24} 0)`}>
          <path d={`M4 ${30 + (i % 2) * 6} q0 -8 8 -8 q8 0 8 8 v34 q0 6 -8 6 q-8 0 -8 -6z`} fill={i === 0 ? color : '#fff'} stroke={color} strokeWidth="2" />
        </g>
      ))}
    </svg>
  )
}

function Portada() {
  return (
    <div className="min-h-full bg-[#f7f5f1] text-neutral-900" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12 sm:py-16">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.05]">Webs que trabajan para pequeños negocios</h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-600">
          Tres demos funcionales de Miguel Cortes. Pruébalas desde el móvil: los datos se guardan en tu navegador y puedes cargar ejemplos o simular un fallo para ver cómo responden.
        </p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {DEMOS.map(d => (
            <a key={d.id} href={'#' + d.id} className="group rounded-2xl bg-white border border-neutral-200 overflow-hidden hover:border-neutral-400 hover:shadow-sm transition">
              <div className="h-40 p-6" style={{ background: d.fondo }}>
                <Mini id={d.id} color={d.color} />
              </div>
              <div className="p-5">
                <p className="text-sm text-neutral-500">{d.negocio}</p>
                <h2 className="text-xl font-bold mt-0.5" style={{ color: d.color }}>{d.titulo}</h2>
                <p className="mt-2 text-neutral-700">{d.texto}</p>
                <p className="mt-4 font-semibold group-hover:underline">Probar la demo →</p>
              </div>
            </a>
          ))}
        </div>
        <p className="mt-10 text-sm text-neutral-500">Hecho con React, TypeScript y Tailwind CSS. Los negocios y los datos de ejemplo son ficticios.</p>
      </div>
    </div>
  )
}

export default function App() {
  const [ruta, setRuta] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const h = () => {
      setRuta(location.hash.slice(1))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  if (ruta === 'reservas') return <Reservas />
  if (ruta === 'presupuesto') return <Presupuesto />
  if (ruta === 'espera') return <Espera />
  return <Portada />
}
