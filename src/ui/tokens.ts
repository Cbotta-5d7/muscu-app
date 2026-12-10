import type { CSSProperties } from 'react'
export const C = {
  bg: '#F5F2FB', text: '#1D1A26', sub: '#6B6679', violet: '#6C4DF6', violetDark: '#5236D9', violetPale: '#EEE8FA',
  fillRun: '#E3DAFF', fillSession: '#DDD3FF', border: '#DCD4EA', green: '#1DAE6B', greenDark: '#13804E', fillGreen: '#CDEFDD',
  blue: '#2F74F0', fillBlue: '#DCE8FE', outlineBlue: '#CFE0FD', red: '#C2364A', red2: '#D13B4D', redBg: '#FDE8EA', redBorder: '#F3C9CF',
  orange: '#E8833A', white: '#FFFFFF',
}
export const FONT = "'Plus Jakarta Sans', system-ui, sans-serif"
export const SHADOW = '0 4px 18px rgba(70,50,140,0.07)'
export const card = (radius = 26): CSSProperties => ({ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: radius })
export const caps: CSSProperties = { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: C.sub }
export const tab: CSSProperties = { fontVariantNumeric: 'tabular-nums' }
export const screen: CSSProperties = { width: '100%', maxWidth: 390, margin: '0 auto', height: '100%', boxSizing: 'border-box', background: C.bg, color: C.text, fontFamily: FONT, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }
export const roundBtn = (bg = '#FFFFFF', color = C.text): CSSProperties => ({ width: 44, height: 44, borderRadius: 22, background: bg, color, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', border: 0, padding: 0, textDecoration: 'none' })
export const inputBox: CSSProperties = { borderRadius: 22, border: '2px solid #DCD4EA', background: '#F5F2FB', color: '#1D1A26', boxSizing: 'border-box', width: '100%' }
export const reset: CSSProperties = { border: 0, background: 'transparent', padding: 0, margin: 0, color: 'inherit', font: 'inherit', textAlign: 'inherit' }
