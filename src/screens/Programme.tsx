import { MuscleIcon } from '../ui/MuscleIcon'
import { weekProgress, weekDone } from '../lib/stats'
import { weekBg } from '../ui/WeekBar'
import { useEffect, useRef } from 'react'
import { useStore, sortedSeances, seanceById, exById, navigate, openSheet, closeSheet, updateSeance, updateItem, removeItem, createSeance, startSession, setState } from '../store'
import { DragList, move } from '../ui/DragList'
import { Sheet } from '../ui/Sheet'
import { SHADOW } from '../ui/tokens'
import { IcGear, IcGrip, IcPlay, IcPlus, IcTrash, IcCheck } from '../ui/Icons'

export function Programme({ seanceId }: { seanceId?: string }) {
  const st = useStore(s => s)
  const seances = sortedSeances(st)
  const seance = seanceById(st, seanceId) ?? seances[0]
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => { bar.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }) }, [seance?.id])
  const select = (id: string) => setState({ route: { name: 'programme', seanceId: id } })
  if (!seance) {
    return (
      <div style={{ flex: 1, padding: 16 }}>
        <button type="button" onClick={() => select(createSeance().id)} style={{ height: 52, width: '100%', borderRadius: 26, border: 0, background: '#EE6100', color: '#FFFFFF', fontSize: 16, fontWeight: 800 }}>Créer une séance</button>
      </div>
    )
  }
  const total = seance.items.reduce((n, i) => n + i.sets, 0)
  return (
    <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
      <div style={{ display: 'flex', gap: 6, background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 18, padding: 4, flex: 'none' }}>
        <div ref={bar} className="noscroll" style={{ flex: 1, display: 'flex', gap: 6, overflowX: 'auto', minWidth: 0 }}>
          {seances.map(s => {
            const on = s.id === seance.id
            return <button key={s.id} type="button" aria-pressed={on} data-testid={'tab-' + s.name} onClick={() => select(s.id)} style={{ flex: '1 0 auto', minWidth: seances.length > 3 ? 92 : 0, height: 44, border: 0, borderRadius: 18, background: weekDone(st, s.id) ? '#CDEFDD' : weekBg(weekProgress(st, s.id), 'transparent', '#C7DBFE'), boxShadow: on ? 'inset 0 0 0 2px #1D1A26' : 'none', color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, font: `${on ? 800 : 700} 15px 'Plus Jakarta Sans', sans-serif`, whiteSpace: 'nowrap', padding: '0 8px' }} data-week={Math.round(weekProgress(st, s.id) * 100)}>{weekDone(st, s.id) && <span data-testid={'done-tab-' + s.name} style={{ display: 'inline-flex', color: '#13804E' }}><IcCheck size={16} /></span>}{s.name}</button>
          })}
        </div>
        <button type="button" aria-label="Ajouter une séance" data-testid="add-seance" onClick={() => select(createSeance().id)} style={{ width: 44, height: 44, flex: 'none', border: 0, borderRadius: 18, background: '#FFEEDF', color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}><IcPlus w={2.6} /></button>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flex: 'none' }}>
        <TitleField value={seance.title} onChange={v => updateSeance(seance.id, { title: v })} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}><span style={{ fontSize: 14, color: '#6B6679' }}>{seance.items.length} exos · {total} séries</span>
          <button type="button" aria-label="Paramètres des séances" data-testid="gear" onClick={() => navigate({ name: 'parametres' })} style={{ width: 44, height: 44, borderRadius: 22, border: 0, padding: 0, background: '#FFFFFF', boxShadow: SHADOW, color: '#C24E00', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcGear /></button></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: '0 1 auto', minHeight: 0 }}>
        <DragList items={seance.items} keyOf={(it, i) => it.exerciseId + i} style={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto' }}
          onReorder={(a, b) => updateSeance(seance.id, { items: move(seance.items, a, b) })}
          render={(it, i, handle) => {
            const ex = exById(st, it.exerciseId)
            return (
              <div data-testid="prog-row" onClick={() => openSheet({ kind: 'editItem', seanceId: seance.id, index: i })} style={{ display: 'flex', alignItems: 'center', gap: 10, height: 66, maxHeight: '100%', minHeight: 40, padding: '0 8px 0 6px', boxSizing: 'border-box', background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 22, cursor: 'pointer' }}>
                <span onPointerDown={handle} onClick={e => e.stopPropagation()} aria-label="Déplacer" style={{ touchAction: 'none', display: 'flex', alignItems: 'center', alignSelf: 'stretch', cursor: 'grab' }}><IcGrip /></span>
                <MuscleIcon muscle={ex?.muscle} size={34} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 15, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex?.name ?? '?'}</span>
                  <span style={{ fontSize: 12, color: '#6B6679', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex?.muscle} · {it.repsMin}-{it.repsMax} reps · RIR {it.rir}</span>
                </div>
                <label onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#6B6679', alignSelf: 'stretch', padding: '3px 0', boxSizing: 'border-box' }}>séries
                  <input data-testid="prog-sets" value={it.sets || ''} inputMode="numeric" onFocus={e => e.target.select()} onChange={e => updateItem(seance.id, i, { sets: Math.min(20, parseInt(e.target.value.replace(/\D/g, '') || '0', 10)) })}
                    style={{ width: 56, height: '100%', maxHeight: 50, borderRadius: 12, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 20, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box', padding: 0 }} />
                </label>
              </div>
            )
          }} />
        <button type="button" data-testid="add-item" onClick={() => openSheet({ kind: 'picker', mode: 'programme', seanceId: seance.id })} style={{ height: 52, flex: 'none', borderRadius: 22, border: '2px dashed #E6DDD5', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 15, fontWeight: 700, color: '#6B6679' }}>
          <IcPlus w={2.6} />Ajouter un exercice</button>
      </div>
      <div style={{ flex: 1 }} />
      <button type="button" data-testid="launch" onClick={() => { startSession(seance.id); navigate({ name: 'muscu' }) }} style={{ height: 64, flex: 'none', borderRadius: 32, border: 0, background: '#EE6100', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 19, fontWeight: 800 }}>
        <IcPlay size={22} />Lancer la {seance.name.charAt(0).toLowerCase() + seance.name.slice(1)}</button>
    </div>
  )
}

/** Titre de la séance (une ligne, comme la maquette). */
function TitleField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input data-testid="seance-title" value={value} onChange={e => onChange(e.target.value)} aria-label="Nom de la séance"
    style={{ background: 'transparent', border: 0, color: '#1D1A26', fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', padding: 0, flex: 1, minWidth: 0, height: 44, textOverflow: 'ellipsis' }} />
}

const label = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' } as const
const num = { height: 64, borderRadius: 22, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 32, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box', width: '100%', fontVariantNumeric: 'tabular-nums' } as const

/** Panneau du bas : séries, répétitions min/max, RIR, note (même style que HistoriqueEdit). */
export function EditItemSheet({ seanceId, index }: { seanceId: string; index: number }) {
  const st = useStore(s => s)
  const seance = seanceById(st, seanceId)
  const it = seance?.items[index]
  if (!seance || !it) return null
  const ex = exById(st, it.exerciseId)
  const n = (v: string) => parseInt(v.replace(/\D/g, '') || '0', 10)
  const up = (p: Parameters<typeof updateItem>[2]) => updateItem(seanceId, index, p)
  return (
    <Sheet>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <span style={{ fontSize: 20, fontWeight: 800 }}>{ex?.name}</span>
        <span style={{ fontSize: 14, color: '#6B6679' }}>{seance.name} · {ex?.muscle}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10 }}>
        <label style={label}>SÉRIES<input data-testid="item-sets" value={it.sets || ''} inputMode="numeric" onFocus={e => e.target.select()} onChange={e => up({ sets: Math.min(20, n(e.target.value)) })} style={num} /></label>
        <label style={label}>REPS MIN<input data-testid="item-min" value={it.repsMin || ''} inputMode="numeric" onFocus={e => e.target.select()} onChange={e => up({ repsMin: n(e.target.value) })} style={num} /></label>
        <label style={label}>REPS MAX<input data-testid="item-max" value={it.repsMax || ''} inputMode="numeric" onFocus={e => e.target.select()} onChange={e => up({ repsMax: n(e.target.value) })} style={num} /></label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
        <label style={label}>RIR<input data-testid="item-rir" value={it.rir} onChange={e => up({ rir: e.target.value })} style={{ ...num, fontSize: 24 }} /></label>
        <label style={label}>NOTE<input data-testid="item-note" value={it.note} onChange={e => up({ note: e.target.value })} style={{ ...num, fontSize: 15, fontWeight: 600, textAlign: 'left', padding: '0 14px' }} /></label>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <button type="button" data-testid="remove-item" onClick={() => { removeItem(seanceId, index); closeSheet() }} style={{ height: 56, borderRadius: 28, border: 0, background: '#FDE8EA', color: '#D13B4D', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
          <IcTrash />Supprimer</button>
        <button type="button" data-testid="close-item" onClick={closeSheet} style={{ height: 56, borderRadius: 28, border: 0, background: '#EE6100', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800 }}>Fermer</button>
      </div>
    </Sheet>
  )
}
