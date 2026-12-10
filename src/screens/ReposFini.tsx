import { useEffect } from 'react'
import { useStore, ackRestDone, getState } from '../store'
import { alarmArmed, beep, vibrate } from '../lib/device'
import { IcPlay, IcSound } from '../ui/Icons'

/** Fin du repos : écran vert. 'flash' clignote 2 s avec bip puis revient ; 'static' attend un geste. */
export function ReposFini() {
  const d = useStore(s => s.restDone)
  useEffect(() => {
    if (!d || d.mode !== 'flash') return
    if (d.sound && getState().settings.beep && !alarmArmed()) beep(2)
    if (d.sound) vibrate()
    const t = setTimeout(ackRestDone, 2000)
    return () => clearTimeout(t)
  }, [d])
  if (!d) return null
  return (
    <div data-testid="repos-fini" style={{ position: 'absolute', inset: 0, zIndex: 50, background: '#1DAE6B' }}>
      <div className={d.mode === 'flash' ? 'blink' : undefined} style={{ position: 'absolute', inset: 0, background: '#1DAE6B' }} />
      <div style={{ position: 'relative', height: '100%', boxSizing: 'border-box', color: '#FFFFFF', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32, textAlign: 'center' }}>
        <IcSound />
        <span style={{ fontSize: 120, fontWeight: 800, lineHeight: 1, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.04em' }}>0:00</span>
        <span style={{ fontSize: 30, fontWeight: 800 }}>Repos terminé</span>
        <span style={{ fontSize: 16, fontWeight: 600, opacity: 0.8 }}>Tout l'écran clignote 2 secondes avec un bip, puis revient à l'exercice</span>
        <button type="button" data-testid="next-set" onClick={ackRestDone} style={{ marginTop: 24, height: 64, padding: '0 40px', borderRadius: 32, border: 0, background: '#FFFFFF', color: '#1DAE6B', display: 'flex', alignItems: 'center', gap: 10, fontSize: 20, fontWeight: 800 }}>Série suivante
          <IcPlay size={20} /></button>
      </div>
    </div>
  )
}
