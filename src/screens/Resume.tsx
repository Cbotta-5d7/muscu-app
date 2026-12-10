import { MuscleIcon } from '../ui/MuscleIcon'
import { useStore, navigate, seanceById, exById } from '../store'
import { mss, fmtKg } from '../lib/format'
import { recordsOf, sessionRows } from '../lib/stats'
import { SHADOW } from '../ui/tokens'

const capsS = { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' } as const
const box = { background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '14px 16px', display: 'flex', flexDirection: 'column' } as const

export function Resume({ sessionId }: { sessionId: string }) {
  const st = useStore(s => s)
  const sess = st.sessions.find(x => x.id === sessionId)
  if (!sess) { queueMicrotask(() => navigate({ name: 'muscu' }, true)); return null }
  const seance = seanceById(st, sess.seanceId)
  const rows = sessionRows(st, sess)
  const planned = rows.reduce((n, r) => n + r.planned, 0)
  const done = rows.filter(r => r.planned).reduce((n, r) => n + r.done, 0)
  const extra = rows.filter(r => !r.planned).reduce((n, r) => n + r.done, 0)
  const records = recordsOf(st, sess)
  return (
    <div className="noscroll" data-testid="resume" style={{ flex: 1, padding: '20px 16px 16px', display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0, overflowY: 'auto' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', color: '#1DAE6B' }}>SÉANCE TERMINÉE</span>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>{seance ? `${seance.name} · ${seance.title}` : 'Séance libre'}</h1>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <div style={{ ...box, gap: 4 }}>
          <span style={capsS}>DURÉE</span>
          <span style={{ fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{mss(((sess.end ?? sess.start) - sess.start) / 1000)}</span>
        </div>
        <div style={{ ...box, gap: 4 }}>
          <span style={capsS}>SÉRIES</span>
          <span data-testid="resume-sets" style={{ fontSize: 30, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{done}<span style={{ fontSize: 18, color: '#6B6679' }}>/{planned}</span>{extra > 0 && <> <span style={{ fontSize: 16, color: '#2F74F0' }}>+{extra}</span></>}</span>
        </div>
      </div>
      {records.length > 0 && (
        <div style={{ ...box, gap: 10 }}>
          <span style={capsS}>RECORDS</span>
          {records.map(r => (
            <div key={r.exerciseId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}><span>{exById(st, r.exerciseId)?.name}</span><span style={{ color: '#1DAE6B', fontVariantNumeric: 'tabular-nums' }}>{fmtKg(r.set.kg)} × {r.set.reps}</span></div>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {rows.map(r => {
          const x = !r.planned
          const ok = x || r.done >= r.planned
          return (
            <div key={r.exerciseId} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 2px', borderBottom: '1px solid #ECE7F3', fontSize: 14 }}>
              <span style={{ width: 22, height: 22, borderRadius: 11, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', background: x ? '#2F74F0' : ok ? '#1DAE6B' : '#C3BCD3', color: '#FFFFFF' }}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
              <MuscleIcon muscle={exById(st, r.exerciseId)?.muscle} size={24} />
              <span style={{ flex: 1, fontWeight: 600 }}>{exById(st, r.exerciseId)?.name}</span>
              <span style={{ color: x ? '#2F74F0' : '#6B6679', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{x ? `hors prog. · ${r.done}` : `${r.done}/${r.planned}`}</span>
            </div>
          )
        })}
      </div>
      <div style={{ flex: 1 }} />
      <button type="button" data-testid="close-resume" onClick={() => navigate({ name: 'muscu' }, true)} style={{ height: 60, flex: 'none', borderRadius: 30, border: 0, background: '#6C4DF6', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800 }}>Fermer</button>
    </div>
  )
}
