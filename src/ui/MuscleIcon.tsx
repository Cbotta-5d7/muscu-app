import type { Muscle } from '../types'

// Silhouette (gris) avec la zone du muscle principal en violet. Vue de dos pour Dos, Triceps, Ischio-jambiers, Fessiers, Mollets.
const BODY = (
  <g fill="#CABFB5">
    <circle cx="20" cy="5.2" r="3.4" />
    <path d="M13.5 10.2c1.6-1 3.8-1.6 6.5-1.6s4.9.6 6.5 1.6c.9.6 1.3 1.5 1.3 2.6l-.6 3.3-1.9 1.2-.4 4.9H15.1l-.4-4.9-1.9-1.2-.6-3.3c0-1.1.4-2 1.3-2.6z" />
    <path d="M12.3 12.4l-1.9 7.6-1.2 7.4h2.2l1.6-7 1.5-5.2zM27.7 12.4l1.9 7.6 1.2 7.4h-2.2l-1.6-7-1.5-5.2z" />
    <path d="M15 22.3h4.6l-.3 7.6-.6 7.9h-2.4l-.5-7.9zM20.4 22.3H25l-.8 7.6-.5 7.9h-2.4l-.6-7.9z" />
  </g>
)
const V = '#EE6100'
const ZONES: Record<Muscle, React.ReactNode> = {
  Pectoraux: <g fill={V}><ellipse cx="17.3" cy="13.4" rx="2.9" ry="2.1" /><ellipse cx="22.7" cy="13.4" rx="2.9" ry="2.1" /></g>,
  Épaules: <g fill={V}><circle cx="13.6" cy="11.6" r="2.3" /><circle cx="26.4" cy="11.6" r="2.3" /></g>,
  Biceps: <g fill={V}><ellipse cx="12" cy="16.4" rx="1.3" ry="2.9" transform="rotate(14 12 16.4)" /><ellipse cx="28" cy="16.4" rx="1.3" ry="2.9" transform="rotate(-14 28 16.4)" /></g>,
  Triceps: <g fill={V}><ellipse cx="12" cy="16.4" rx="1.3" ry="2.9" transform="rotate(14 12 16.4)" /><ellipse cx="28" cy="16.4" rx="1.3" ry="2.9" transform="rotate(-14 28 16.4)" /></g>,
  Dos: <path fill={V} d="M14.6 11.2c1.6-.8 3.4-1.1 5.4-1.1s3.8.3 5.4 1.1l-.8 5.6-2.3 3.6h-4.6l-2.3-3.6z" />,
  Abdominaux: <rect fill={V} x="17.6" y="15.4" width="4.8" height="6.4" rx="1.2" />,
  Quadriceps: <g fill={V}><path d="M15.3 23.2h4.1l-.4 6.4h-3.2z" /><path d="M20.6 23.2h4.1l-.5 6.4H21z" /></g>,
  'Ischio-jambiers': <g fill={V}><path d="M15.6 25h3.7l-.3 5h-3z" /><path d="M20.7 25h3.7l-.4 5h-3z" /></g>,
  Fessiers: <g fill={V}><ellipse cx="17.5" cy="23.6" rx="2.4" ry="1.9" /><ellipse cx="22.5" cy="23.6" rx="2.4" ry="1.9" /></g>,
  Adducteurs: <g fill={V}><path d="M18 23h1.6l-.3 6.2h-1.4zM20.4 23H22l.1 6.2h-1.4z" /></g>,
  Mollets: <g fill={V}><ellipse cx="17" cy="32.6" rx="1.1" ry="2.6" /><ellipse cx="23" cy="32.6" rx="1.1" ry="2.6" /></g>,
}
const LOWER = new Set<Muscle>(['Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Adducteurs', 'Mollets'])
const BACK = new Set<Muscle>(['Dos', 'Triceps', 'Ischio-jambiers', 'Fessiers', 'Mollets'])

/** Icône du muscle principal, dans une pastille ronde #FFEEDF. */
export function MuscleIcon({ muscle, size = 36, bg = '#FFEEDF' }: { muscle: Muscle | undefined; size?: number; bg?: string }) {
  if (!muscle) return null
  return (
    <span aria-hidden="true" title={muscle} style={{ position: 'relative', width: size, height: size, flex: 'none', borderRadius: size / 2, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <svg width={size} height={size} viewBox={muscle === 'Mollets' ? '8 18 24 24' : LOWER.has(muscle) ? '8 15 24 24' : '6 1.5 28 28'}>
        {BODY}
        {BACK.has(muscle) && <path d="M20 8.6v13.6" stroke="#BFB4A9" strokeWidth="0.6" />}
        {ZONES[muscle]}
      </svg>
    </span>
  )
}
