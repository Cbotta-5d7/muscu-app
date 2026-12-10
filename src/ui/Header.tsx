import { useStore, activeSession, seanceById, navigate, muscuTarget, type Route } from '../store'
import { mss } from '../lib/format'
import { C, FONT } from './tokens'
import { IcTimer } from './Icons'

const TABS: [Route['name'], string][] = [['programme', 'Programme'], ['exercices', 'Exercices'], ['muscu', 'Muscu'], ['historique', 'Historique']]
const tabOf = (r: Route): string => (r.name === 'exercise' || r.name === 'resume' ? 'muscu' : r.name)

export function Header() {
  const route = useStore(s => s.route)
  const sess = useStore(activeSession)
  const seance = useStore(s => seanceById(s, sess?.seanceId))
  const rest = useStore(s => s.rest)
  const now = useStore(s => s.now)
  const current = tabOf(route)
  const restLeft = rest ? Math.max(0, (rest.endsAt - now) / 1000) : 0
  return (
    <div style={{ height: 112, flex: 'none', boxSizing: 'border-box', background: C.bg, color: C.text, fontFamily: FONT, display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 60, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        {sess ? (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', color: C.sub }}>{(seance?.name ?? 'Séance libre').toUpperCase()} · EN COURS</span>
            <span data-testid="elapsed" style={{ fontSize: 24, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>{mss((now - sess.start) / 1000)}</span>
          </div>
        ) : (
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>Muscu</span>
        )}
        {rest && (
          <a href="#" data-testid="rest-pill" onClick={e => { e.preventDefault(); navigate({ name: 'exercise', id: rest.exerciseId }) }} style={{ display: 'flex', alignItems: 'center', gap: 8, height: 44, padding: '0 16px', borderRadius: 22, background: C.violet, color: '#FFFFFF', textDecoration: 'none', fontWeight: 800, fontSize: 18, fontVariantNumeric: 'tabular-nums' }}>
            <IcTimer />
            {mss(restLeft)}
          </a>
        )}
      </div>
      <nav style={{ height: 52, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', borderBottom: '1px solid #EEE8FA' }} aria-label="Onglets">
        {TABS.map(([k, label]) => (
          <a key={k} href={'#' + k} onClick={e => { e.preventDefault(); navigate(k === 'muscu' && current !== 'muscu' ? muscuTarget() : ({ name: k } as Route)) }} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, fontWeight: 700, textDecoration: 'none', color: k === current ? '#1D1A26' : '#6B6679', borderBottom: `3px solid ${k === current ? '#6C4DF6' : 'transparent'}` }}>
            {k === 'muscu' && sess && <span className="pulse" style={{ width: 8, height: 8, borderRadius: 4, background: '#6C4DF6', boxShadow: '0 0 0 4px rgba(108,77,246,0.22)' }} />}
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
