import { MuscleIcon } from '../ui/MuscleIcon'
import { useState } from 'react'
import { useStore, openSheet, closeSheet, updateSet, deleteSet, seanceById, exById, type State } from '../store'
import { dayLong, fmtKg, minutes, parseNum, plural } from '../lib/format'
import { sessionRows } from '../lib/stats'
import { NumField } from '../ui/NumField'
import { Sheet } from '../ui/Sheet'
import { SHADOW } from '../ui/tokens'
import { IcTrash } from '../ui/Icons'

const sessionMeta = (st: State, id: string) => {
  const sess = st.sessions.find(x => x.id === id)!
  const seance = seanceById(st, sess.seanceId)
  return { sess, name: seance?.name ?? 'Séance libre', dur: minutes((sess.end ?? st.now) - sess.start) }
}

export function Historique() {
  const st = useStore(s => s)
  const sessions = st.sessions.filter(x => st.sets.some(y => y.sessionId === x.id)).sort((a, b) => b.start - a.start)
  return (
    <div className="noscroll" style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
      {sessions.length === 0 && <span style={{ fontSize: 14, color: '#6B6679' }}>Aucune séance pour l'instant.</span>}
      {sessions.map(sess => {
        const { name, dur } = sessionMeta(st, sess.id)
        const sets = st.sets.filter(x => x.sessionId === sess.id)
        return (
          <div key={sess.id} data-testid="hist-session" style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10, flex: 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 800 }}>{dayLong(sess.start)}</span>
              <span style={{ fontSize: 13, color: '#6B6679' }}>{name} · {dur} · {plural(sets.length, 'série')}</span>
            </div>
            {sessionRows(st, sess).filter(r => r.done).map(r => (
              <div key={r.exerciseId} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}><MuscleIcon muscle={exById(st, r.exerciseId)?.muscle} size={24} />{exById(st, r.exerciseId)?.name} {!r.planned && <span style={{ color: '#2F74F0', fontWeight: 600, fontSize: 12 }}>hors programme</span>}</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {sets.filter(x => x.exerciseId === r.exerciseId).sort((a, b) => a.ts - b.ts).map(x => (
                    <button className="hit" key={x.id} type="button" data-testid="hist-set" onClick={() => openSheet({ kind: 'editSet', setId: x.id })} style={{ padding: '6px 10px', border: 0, borderRadius: 14, background: '#EEE8FA', color: '#1D1A26', fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmtKg(x.kg)}×{x.reps}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}

export function EditSetSheet({ setId }: { setId: string }) {
  const st = useStore(s => s)
  const set = st.sets.find(x => x.id === setId)
  const [kg, setKg] = useState(set ? fmtKg(set.kg) : '')
  const [reps, setReps] = useState(set ? String(set.reps) : '')
  if (!set) return null
  const same = st.sets.filter(x => x.sessionId === set.sessionId && x.exerciseId === set.exerciseId).sort((a, b) => a.ts - b.ts)
  const n = same.findIndex(x => x.id === set.id) + 1
  const sess = st.sessions.find(x => x.id === set.sessionId)!
  const k = parseNum(kg), r = parseInt(reps, 10)
  const ok = Number.isFinite(k) && k >= 0 && r > 0
  return (
    <Sheet>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 20, fontWeight: 800 }}>Modifier la série {n}</span>
        <span style={{ fontSize: 14, color: '#6B6679' }}>{exById(st, set.exerciseId)?.name} · {dayLong(sess.start)}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <NumField label="KG" value={kg} onChange={setKg} decimal testId="edit-kg" />
        <NumField label="RÉPÉTITIONS" value={reps} onChange={setReps} testId="edit-reps" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <button type="button" data-testid="delete-set" onClick={() => { deleteSet(set.id); closeSheet() }} style={{ height: 56, borderRadius: 28, border: 0, background: '#FDE8EA', color: '#D13B4D', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
          <IcTrash />Supprimer</button>
        <button type="button" data-testid="save-set" disabled={!ok} onClick={() => { updateSet(set.id, Math.round(k * 100) / 100, r); closeSheet() }} style={{ height: 56, borderRadius: 28, border: 0, background: '#6C4DF6', opacity: ok ? 1 : 0.5, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800 }}>Enregistrer</button>
      </div>
    </Sheet>
  )
}
