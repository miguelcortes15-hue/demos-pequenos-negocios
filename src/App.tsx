import { useEffect, useState } from 'react'
import Reservas from './demos/reservas/Reservas'
import Presupuesto from './demos/presupuesto/Presupuesto'
import Espera from './demos/espera/Espera'
import Taller from './demos/taller/Taller'
import Peluqueria from './demos/peluqueria/Peluqueria'
import Sushi from './demos/sushi/Sushi'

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
  {
    id: 'taller',
    negocio: 'Talleres Ruedas Norte',
    titulo: 'Cita para el taller',
    texto: 'Servicios con precio orientativo, huecos según elevadores libres y seguimiento del coche con código y matrícula.',
    color: '#16191d',
    fondo: '#f5b301',
  },
  {
    id: 'peluqueria',
    negocio: 'Estudio Nácar',
    titulo: 'Cita en la peluquería',
    texto: 'Varios servicios en una cita, elección de profesional o «me da igual», y agenda del salón por persona.',
    color: '#5b2a3c',
    fondo: '#f1e4de',
  },
  {
    id: 'sushi',
    negocio: 'Sushi Kaze',
    titulo: 'Carta y pedido para recoger',
    texto: 'Carta con filtros de alérgenos, pedido con hora de recogida, envío por WhatsApp y pantalla de cocina.',
    color: '#d6402b',
    fondo: '#161412',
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
  if (id === 'taller')
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
        <path d="M22 50 l8 -16 h44 l12 16z" fill="#fff" stroke={color} strokeWidth="2.5" />
        <rect x="14" y="48" width="84" height="12" rx="4" fill={color} />
        <circle cx="34" cy="62" r="7" fill="#fff" stroke={color} strokeWidth="3" />
        <circle cx="80" cy="62" r="7" fill="#fff" stroke={color} strokeWidth="3" />
        <rect x="44" y="14" width="36" height="10" rx="2" fill="#fff" stroke={color} strokeWidth="2" />
        <text x="62" y="22" textAnchor="middle" fontSize="7" fontWeight="800" fill={color}>1234 BCD</text>
      </svg>
    )
  if (id === 'peluqueria')
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
        <circle cx="38" cy="54" r="9" fill="none" stroke={color} strokeWidth="3" />
        <circle cx="62" cy="54" r="9" fill="none" stroke={color} strokeWidth="3" />
        <path d="M44 47 L76 12 M56 47 L28 16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
        <rect x="84" y="14" width="6" height="52" rx="2" fill={color} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x="90" y={16 + i * 6} width="10" height="2.5" fill={color} />)}
      </svg>
    )
  if (id === 'sushi')
    return (
      <svg viewBox="0 0 120 80" className="w-full h-full" aria-hidden>
        <circle cx="38" cy="40" r="20" fill="#f4efe6" />
        <circle cx="38" cy="40" r="13" fill="#fff" />
        <circle cx="38" cy="40" r="6" fill={color} />
        <ellipse cx="84" cy="50" rx="20" ry="10" fill="#fff" />
        <path d="M64 46 q20 -20 40 0" fill={color} />
        <path d="M70 20 L108 30 M72 14 L110 26" stroke="#f4efe6" strokeWidth="2.5" strokeLinecap="round" />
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
          Seis demos funcionales de Miguel Cortes. Pruébalas desde el móvil: los datos se guardan en tu navegador y puedes cargar ejemplos o simular un fallo para ver cómo responden.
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
  if (ruta === 'taller') return <Taller />
  if (ruta === 'peluqueria') return <Peluqueria />
  if (ruta === 'sushi') return <Sushi />
  return <Portada />
}
