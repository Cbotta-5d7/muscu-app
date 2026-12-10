// Corps humain avec le muscle principal en couleur (react-body-highlighter, licence MIT), cadré sur la zone utile.
import Model from 'react-body-highlighter'
import type { Muscle as BodyMuscle } from 'react-body-highlighter'
import type { Muscle } from '../types'

type View = { type: 'anterior' | 'posterior'; muscles: BodyMuscle[]; box: [number, number, number] } // x, y, côté (repère 100 × 200)
const UP: [number, number, number] = [5, 0, 90]
const LEG: [number, number, number] = [5, 75, 90]
const VIEWS: Record<Muscle, View> = {
  Pectoraux: { type: 'anterior', muscles: ['chest'], box: UP },
  Épaules: { type: 'anterior', muscles: ['front-deltoids'], box: UP },
  Biceps: { type: 'anterior', muscles: ['biceps'], box: UP },
  Triceps: { type: 'posterior', muscles: ['triceps'], box: UP },
  Dos: { type: 'posterior', muscles: ['upper-back', 'lower-back'], box: UP },
  Abdominaux: { type: 'anterior', muscles: ['abs', 'obliques'], box: UP },
  Quadriceps: { type: 'anterior', muscles: ['quadriceps'], box: LEG },
  'Ischio-jambiers': { type: 'posterior', muscles: ['hamstring'], box: LEG },
  Fessiers: { type: 'posterior', muscles: ['gluteal'], box: LEG },
  Adducteurs: { type: 'posterior', muscles: ['adductor'], box: LEG },
  Mollets: { type: 'posterior', muscles: ['calves', 'left-soleus', 'right-soleus'], box: [5, 105, 90] },
}

/** Pastille ronde avec la silhouette et le muscle principal en orange. */
export function MuscleIcon({ muscle, size = 36, bg = '#FFEEDF' }: { muscle: Muscle | undefined; size?: number; bg?: string }) {
  if (!muscle) return null
  const v = VIEWS[muscle]
  const [x, y, side] = v.box
  const k = size / side
  return (
    <span aria-hidden="true" title={muscle} style={{ position: 'relative', width: size, height: size, flex: 'none', borderRadius: size / 2, background: bg, overflow: 'hidden', display: 'block' }}>
      <span style={{ position: 'absolute', left: -x * k, top: -y * k, width: 100 * k, height: 200 * k, display: 'block', pointerEvents: 'none' }}>
        <Model type={v.type} data={[{ name: muscle, muscles: v.muscles }]} bodyColor="#D9CFC6" highlightedColors={['#EE6100']} style={{ width: '100%', height: '100%', padding: 0, margin: 0 }} svgStyle={{ width: '100%', height: '100%', display: 'block' }} />
      </span>
    </span>
  )
}
