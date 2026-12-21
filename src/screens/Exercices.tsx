import { MuscleIcon } from '../ui/MuscleIcon'
import { useState } from 'react'
import { useStore, openSheet, navigate, closeSheet, addItem, addToSession, createExercise, getState } from '../store'
import { mss, parseMss } from '../lib/format'
import { MUSCLES, type Exercise, type Muscle } from '../types'
import { LumbarPill } from '../ui/Pill'
import { Sheet } from '../ui/Sheet'
import { SHADOW } from '../ui/tokens'
import { IcClock, IcInfo, IcPlus, IcSearch } from '../ui/Icons'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

function CatalogList({ onPick, picker }: { onPick: (e: Exercise) => void; picker?: boolean }) {
  const exercises = useStore(s => s.exercises)
  const [q, setQ] = useState('')
  const list = exercises.filter(e => !e.archived && (!q || norm(e.name + ' ' + e.muscle + ' ' + e.equipment).includes(norm(q))))
  const groups = MUSCLES.map(m => ({ m, items: list.filter(e => e.muscle === m).sort((a, b) => a.name.localeCompare(b.name)) })).filter(g => g.items.length)
  return (
    <>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, height: 48, flex: 'none', padding: '0 16px', borderRadius: 30, background: picker ? '#F7F4F1' : '#FFFFFF', color: '#6B6679' }}>
        <IcSearch />
        <input data-testid="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un exercice" aria-label="Rechercher un exercice" style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, color: '#1D1A26', fontSize: 15 }} />
      </label>
      {groups.map(g => (
        <div key={g.m} style={{ display: 'flex', flexDirection: 'column', flex: 'none' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 30, fontSize: 12, fontWeight: 800, letterSpacing: '0.08em', color: '#EE6100' }}>{g.m.toUpperCase()}<span style={{ color: '#6B6679', fontWeight: 600 }}>{g.items.length}</span></div>
          <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 22, overflow: 'hidden' }}>
            {g.items.map(x => (
              <div key={x.id} data-testid={'cat-' + x.name} onClick={() => onPick(x)} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 46, padding: '0 6px 0 14px', borderBottom: '1px solid #F2EDE8', cursor: 'pointer' }}>
                <MuscleIcon muscle={x.muscle} size={30} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', padding: '4px 0' }}>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{x.name}</span>
                  {x.lumbar && <LumbarPill small />}
                  {x.status === 'Probable' && <span style={{ fontSize: 12, color: '#6B6679' }}>Probable</span>}
                </span>
                <span style={{ fontSize: 13, color: '#6B6679', fontVariantNumeric: 'tabular-nums', display: 'flex', alignItems: 'center', gap: 4 }}><IcClock />{mss(x.rest)}</span>
                <button type="button" aria-label="Infos" data-testid={'info-' + x.name} onClick={e => { e.stopPropagation(); openSheet({ kind: 'info', exerciseId: x.id }) }} style={{ width: 44, height: 44, border: 0, padding: 0, background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2F74F0', flex: 'none' }}><IcInfo size={18} /></button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  )
}

export function Exercices() {
  return (
    <>
      <div className="noscroll" style={{ flex: 1, padding: 16, paddingBottom: 100, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
        <CatalogList onPick={x => navigate({ name: 'exercise', id: x.id })} />
      </div>
      <button type="button" aria-label="Ajouter un exercice" data-testid="fab" onClick={() => openSheet({ kind: 'newExercise' })} style={{ position: 'absolute', right: 20, bottom: 24, width: 64, height: 64, borderRadius: 22, border: 0, background: '#EE6100', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 24px rgba(238,97,0,0.35)', zIndex: 5 }}><IcPlus size={26} w={2.8} /></button>
    </>
  )
}

/** Choix dans le catalogue : « Autre exercice » (séance) ou « Ajouter un exercice » (Programme). */
export function PickerSheet({ mode, seanceId }: { mode: 'session' | 'programme'; seanceId?: string }) {
  return (
    <Sheet height={10000} gap={12} padding="12px 16px 24px" style={{ background: '#F7F4F1' }}>
      <span style={{ fontSize: 20, fontWeight: 800, flex: 'none' }}>{mode === 'session' ? 'Autre exercice' : 'Ajouter un exercice'}</span>
      <CatalogList picker onPick={x => {
        if (mode === 'programme' && seanceId) { addItem(seanceId, x.id); closeSheet() }
        else { addToSession(x.id); navigate({ name: 'exercise', id: x.id }) }
      }} />
    </Sheet>
  )
}

const fieldLabel = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' } as const
const line = { height: 48, borderRadius: 22, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 16, fontWeight: 500, padding: '0 14px', boxSizing: 'border-box', width: '100%' } as const

export function NewExerciseSheet() {
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<Muscle>('Pectoraux')
  const [rest, setRest] = useState(mss(getState().settings.defaultRest))
  const r = parseMss(rest)
  const ok = name.trim() && r > 0
  return (
    <Sheet>
      <span style={{ fontSize: 20, fontWeight: 800 }}>Nouvel exercice</span>
      <label style={fieldLabel}>NOM<input data-testid="new-name" value={name} onChange={e => setName(e.target.value)} style={line} /></label>
      <label style={fieldLabel}>MUSCLE
        <select value={muscle} onChange={e => setMuscle(e.target.value as Muscle)} style={line}>{MUSCLES.map(m => <option key={m}>{m}</option>)}</select>
      </label>
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15, fontWeight: 700 }}>Temps de repos
        <input value={rest} onChange={e => setRest(e.target.value)} style={{ width: 96, height: 48, borderRadius: 18, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 20, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box' }} />
      </label>
      <span style={{ fontSize: 13, color: '#6B6679' }}>Les autres champs se remplissent ensuite dans la bulle info.</span>
      <button type="button" data-testid="create-exercise" disabled={!ok} onClick={() => { const ex = createExercise({ name: name.trim(), muscle, rest: r }); openSheet({ kind: 'info', exerciseId: ex.id }) }}
        style={{ height: 56, borderRadius: 28, border: 0, background: '#EE6100', opacity: ok ? 1 : 0.5, color: '#FFFFFF', fontSize: 16, fontWeight: 800 }}>Créer</button>
    </Sheet>
  )
}
