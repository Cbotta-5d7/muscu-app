import type { CSSProperties, ReactNode } from 'react'
import { closeSheet } from '../store'
import { SHADOW } from './tokens'

/** Panneau du bas : voile sous l'en-tête, rayon 36 px, poignée. */
export function Sheet({ children, height, gap = 16, padding = '12px 20px 24px', onClose = closeSheet, style }: { children: ReactNode; height?: number; gap?: number; padding?: string; onClose?: () => void; style?: CSSProperties }) {
  return (
    <>
      <div onClick={onClose} style={{ position: 'absolute', left: 0, right: 0, top: 112, bottom: 0, background: 'rgba(40,25,15,0.32)', zIndex: 20 }} />
      <div className="sheet noscroll" role="dialog" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, maxHeight: 'calc(100% - 112px)', overflowY: 'auto', boxSizing: 'border-box', background: '#FFFFFF', boxShadow: SHADOW, borderRadius: '36px 36px 0 0', padding, display: 'flex', flexDirection: 'column', gap, zIndex: 21, ...style }}>
        <span style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, background: '#E6DDD5', flex: 'none' }} />
        {children}
      </div>
    </>
  )
}
