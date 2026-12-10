// Corps humain avec le muscle principal en couleur (react-body-highlighter, licence MIT), cadré sur la zone utile.
import Model from 'react-body-highlighter'
import type { Muscle as BodyMuscle } from 'react-body-highlighter'
import type { Muscle } from '../types'

type View = { type: 'anterior' | 'posterior'; muscles: BodyMuscle[]; c: [number, number, number] } // centre x, centre y, côté (repère 100 × 200)
// Cadrage sur la zone du muscle, les deux côtés du corps visibles.
const VIEWS: Record<Muscle, View> = {
  Pectoraux: { type: 'anterior', muscles: ['chest'], c: [50, 52, 58] },
  Épaules: { type: 'anterior', muscles: ['front-deltoids'], c: [50, 47, 70] },
  Biceps: { type: 'anterior', muscles: ['biceps'], c: [50, 60, 74] },
  Triceps: { type: 'posterior', muscles: ['triceps'], c: [50, 65, 78] },
  Dos: { type: 'posterior', muscles: ['upper-back', 'lower-back'], c: [50, 68, 70] },
  Abdominaux: { type: 'anterior', muscles: ['abs', 'obliques'], c: [50, 82, 60] },
  Quadriceps: { type: 'anterior', muscles: ['quadriceps'], c: [50, 121, 60] },
  'Ischio-jambiers': { type: 'posterior', muscles: ['hamstring'], c: [50, 144, 56] },
  Fessiers: { type: 'posterior', muscles: ['gluteal'], c: [50, 113, 52] },
  Adducteurs: { type: 'posterior', muscles: ['adductor'], c: [50, 133, 46] },
  Mollets: { type: 'posterior', muscles: ['calves', 'left-soleus', 'right-soleus'], c: [50, 180, 58] },
}

/** Pastille ronde avec la silhouette et le muscle principal en orange. */
export function MuscleIcon({ muscle, size = 36, bg = '#FFEEDF' }: { muscle: Muscle | undefined; size?: number; bg?: string }) {
  if (!muscle) return null
  const v = VIEWS[muscle]
  const [cx, cy, side] = v.c
  const x = cx - side / 2, y = cy - side / 2
  const k = size / side
  return (
    <span aria-hidden="true" title={muscle} style={{ position: 'relative', width: size, height: size, flex: 'none', borderRadius: size / 2, background: bg, overflow: 'hidden', display: 'block' }}>
      <span style={{ position: 'absolute', left: -x * k, top: -y * k, width: 100 * k, height: 200 * k, display: 'block', pointerEvents: 'none' }}>
        <Model type={v.type} data={[{ name: muscle, muscles: v.muscles }]} bodyColor="#D9CFC6" highlightedColors={['#EE6100']} style={{ width: '100%', height: '100%', padding: 0, margin: 0 }} svgStyle={{ width: '100%', height: '100%', display: 'block' }} />
      </span>
    </span>
  )
}
