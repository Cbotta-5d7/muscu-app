// Corps humain détaillé avec le muscle principal en orange, cadré sur le muscle (tracés : bodyPaths.ts, licence MIT).
import { BACK, FRONT, VIEWS } from './bodyPaths'
import type { Muscle } from '../types'

/** Pastille ronde : silhouette grise, muscle principal en orange. */
export function MuscleIcon({ muscle, size = 36, bg = '#FFEEDF' }: { muscle: Muscle | undefined; size?: number; bg?: string }) {
  const v = muscle && VIEWS[muscle]
  if (!v) return null
  const parts = v.side === 'f' ? FRONT : BACK
  return (
    <span aria-hidden="true" title={muscle} style={{ width: size, height: size, flex: 'none', borderRadius: size / 2, background: bg, overflow: 'hidden', display: 'block' }}>
      <svg width={size} height={size} viewBox={`${v.box[0]} ${v.box[1]} ${v.box[2]} ${v.box[2]}`} style={{ display: 'block' }}>
        {parts.map(p => {
          const on = v.slugs.includes(p.s)
          return p.d.map((d, i) => <path key={p.s + i} d={d} fill={on ? '#EE6100' : '#D9CFC6'} />)
        })}
      </svg>
    </span>
  )
}
