import { MuscleIcon } from '../ui/MuscleIcon'
import { useStore, activeSession, seanceById, navigate, openSheet, finishSession, exById, removeFromSession } from '../store'
import { sessionRows } from '../lib/stats'
import { FillCard } from '../ui/FillCard'
import { SHADOW } from '../ui/tokens'
import { IcCheck, IcPlay, IcPlus, IcStop, IcTrash } from '../ui/Icons'

export function MainSession() {
  const st = useStore(s => s)
  const sess = activeSession(st)!
  const seance = seanceById(st, sess.seanceId)
  const rows = sessionRows(st, sess)
  const plannedTotal = rows.reduce((n, r) => n + r.planned, 0)
  const doneTotal = rows.reduce((n, r) => n + (r.planned ? Math.min(r.done, r.planned) : 0), 0)
  const pct = plannedTotal ? Math.round((doneTotal / plannedTotal) * 100) : 0
  const finish = () => { const id = finishSession(); navigate(id ? { name: 'resume', sessionId: id } : { name: 'muscu' }, true) }
  return (
    <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
      <FillCard testId="session-card" pct={pct} fill="#FFD8B8" style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: 'none' }}>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#C24E00', letterSpacing: '0.04em' }}>{(seance?.name ?? 'Séance libre').toUpperCase()}</span>
          <span style={{ fontSize: 18, fontWeight: 800 }}>{seance?.title ?? 'Au fil de l\'eau'}</span>
        </div>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', flex: 'none' }}>
          <span style={{ fontSize: 26, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>{pct} %</span>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#6B6679' }}>{doneTotal} / {plannedTotal} séries</span>
        </div>
      </FillCard>
      <div className="noscroll" style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '0 1 auto', minHeight: 0, overflowY: 'auto' }}>
        {rows.map(r => {
          const ex = exById(st, r.exerciseId)
          const extra = r.planned === 0
          const full = !extra && r.done >= r.planned
          const color = extra ? '#2F74F0' : full ? '#13804E' : '#EE6100'
          const countColor = full ? '#13804E' : extra ? '#2F74F0' : '#1D1A26'
          const fill = extra ? '#DCE8FE' : full ? '#CDEFDD' : '#FFE0C7'
          const second = extra ? `${ex?.muscle ?? ''} · Hors programme` : `${ex?.muscle ?? ''} · ${r.item!.repsMin}-${r.item!.repsMax} reps`
          const remove = () => {
            const msg = r.done ? `Retirer ${ex?.name ?? 'cet exercice'} de cette séance ? ${r.done === 1 ? 'La série du jour sera effacée' : `Les ${r.done} séries du jour seront effacées`}. Le programme ne change pas.` : `Retirer ${ex?.name ?? 'cet exercice'} de cette séance ? Le programme ne change pas.`
            if (window.confirm(msg)) removeFromSession(r.exerciseId)
          }
          return (
            <div key={r.exerciseId} style={{ display: 'flex', alignItems: 'stretch', gap: 6, flex: '0 1 62px', minHeight: 44 }}>
            <FillCard testId={'exo-' + (ex?.name ?? '')} as="button" onClick={() => navigate({ name: 'exercise', id: r.exerciseId })}
              pct={extra ? 100 : (r.done / r.planned) * 100} fill={fill}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 12px 0 16px', flex: 1, minWidth: 0, minHeight: 44, boxSizing: 'border-box', background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 22, border: `1px solid ${extra ? '#CFE0FD' : 'transparent'}` }}>
              <MuscleIcon muscle={ex?.muscle} size={36} bg="rgba(255,255,255,0.75)" />
              <div style={{ position: 'relative', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex?.name ?? '?'}</span>
                <span style={{ fontSize: 12, fontWeight: 500, color: '#6B6679', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{second}</span>
              </div>
              <span style={{ position: 'relative', fontSize: 15, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: countColor }}>{extra ? `${r.done} série${r.done > 1 ? 's' : ''}` : `${r.done}/${r.planned}`}</span>
              <span style={{ position: 'relative', width: 40, height: 40, maxHeight: '100%', flex: 'none', borderRadius: 20, background: 'rgba(255,255,255,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
                {full ? <IcCheck /> : <IcPlay size={16} />}
              </span>
            </FillCard>
            <button type="button" aria-label={`Retirer ${ex?.name ?? ''} de la séance`} data-testid={'remove-' + (ex?.name ?? '')} onClick={remove}
              style={{ width: 44, flex: 'none', border: 0, borderRadius: 22, background: 'transparent', color: '#B3ADBA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcTrash /></button>
            </div>
          )
        })}
      </div>
      <div style={{ flex: 1 }} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, flex: 'none' }}>
        <button type="button" data-testid="other-exercise" onClick={() => openSheet({ kind: 'picker', mode: 'session' })} style={{ height: 56, borderRadius: 28, border: '2px solid #E6DDD5', background: 'transparent', color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
          <IcPlus />Autre exercice</button>
        <button type="button" data-testid="finish" onClick={finish} style={{ height: 56, borderRadius: 28, border: 0, background: '#FDE8EA', color: '#D13B4D', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
          <IcStop />Terminer</button>
      </div>
    </div>
  )
}
