// Corps humain détaillé avec le muscle principal en rouge, cadré sur le muscle (tracés : bodyPaths.ts, licence MIT).
// Rendu en relief : dégradés, éclairage SVG et fibres musculaires.
import { useId } from 'react'
import { BACK, FRONT, VIEWS } from './bodyPaths'
import type { Muscle } from '../types'

/** Pastille ronde : corps gris en relief, muscle principal en rouge avec ses fibres. */
export function MuscleIcon({ muscle, size = 36, bg = '#FFEEDF' }: { muscle: Muscle | undefined; size?: number; bg?: string }) {
  const uid = useId().replace(/:/g, '')
  const v = muscle && VIEWS[muscle]
  if (!v) return null
  const parts = v.side === 'f' ? FRONT : BACK
  const [x, y, s] = v.box
  const k = s / 300 // échelle des effets selon le cadrage
  const paths = (on: boolean) => parts.filter(p => v.slugs.includes(p.s) === on).flatMap(p => p.d.map((d, i) => <path key={p.s + i} d={d} />))
  return (
    <span aria-hidden="true" title={muscle} style={{ width: size, height: size, flex: 'none', borderRadius: size / 2, background: bg, overflow: 'hidden', display: 'block' }}>
      <svg width={size} height={size} viewBox={`${x} ${y} ${s} ${s}`} style={{ display: 'block' }}>
        <defs>
          <linearGradient id={'g' + uid} x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#E9E6E3" /><stop offset="1" stopColor="#9E9893" /></linearGradient>
          <linearGradient id={'m' + uid} x1="0" y1="0" x2="0.5" y2="1"><stop offset="0" stopColor="#F27A5E" /><stop offset="1" stopColor="#B3261E" /></linearGradient>
          <filter id={'r' + uid} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur in="SourceAlpha" stdDeviation={5 * k} result="b" />
            <feSpecularLighting in="b" surfaceScale={6} specularConstant={0.7} specularExponent={16} lightingColor="#FFFFFF" result="sp"><feDistantLight azimuth={235} elevation={50} /></feSpecularLighting>
            <feComposite in="sp" in2="SourceAlpha" operator="in" result="spc" />
            <feGaussianBlur in="SourceAlpha" stdDeviation={2.5 * k} result="e" />
            <feComposite in="SourceAlpha" in2="e" operator="out" result="edge" />
            <feFlood floodColor="#3A2A25" floodOpacity="0.45" />
            <feComposite in2="edge" operator="in" result="dark" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="dark" /><feMergeNode in="spc" /></feMerge>
          </filter>
          <filter id={'f' + uid} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency={`${0.012 / k} ${0.09 / k}`} numOctaves={2} seed={3} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.35  0 0 0 0 0.05  0 0 0 0 0.03  0 0 0 1.4 -0.55" result="fib" />
            <feComposite in="fib" in2="SourceAlpha" operator="in" result="fibc" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="fibc" /></feMerge>
          </filter>
        </defs>
        <g fill={`url(#g${uid})`} stroke="#8F8781" strokeWidth={0.8 * k} filter={`url(#r${uid})`}>{paths(false)}</g>
        <g filter={`url(#r${uid})`}><g fill={`url(#m${uid})`} stroke="#8E1F18" strokeWidth={0.8 * k} filter={`url(#f${uid})`}>{paths(true)}</g></g>
      </svg>
    </span>
  )
}
