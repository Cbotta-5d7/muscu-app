import { useEffect, useRef, useState } from 'react'
import { useStore, exById, updateExercise, closeSheet, navigate, setMyPhoto, deleteExercise } from '../store'
import { mss, parseMss } from '../lib/format'
import { resizePhoto } from '../lib/device'
import { sync } from '../lib/sync'
import { Sheet } from '../ui/Sheet'
import { IcCamera, IcCheck, IcClose, IcTrash } from '../ui/Icons'
import { MUSCLES, type Muscle } from '../types'

const label = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' } as const
const area = { borderRadius: 22, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 16, fontWeight: 500, lineHeight: 1.45, padding: '12px 14px', resize: 'none', letterSpacing: 0, boxSizing: 'border-box', width: '100%' } as const
const line = { ...area, height: 48, padding: '0 14px' } as const

export function usePhoto(myPhoto: string, official: string) {
  const [url, setUrl] = useState<string>('')
  useEffect(() => {
    let alive = true, obj = ''
    if (myPhoto) {
      void sync.fetchPhoto(myPhoto).then(b => {
        if (!alive) return
        if (b) { obj = URL.createObjectURL(b); setUrl(obj) } else setUrl(official)
      })
    } else setUrl(official)
    return () => { alive = false; if (obj) URL.revokeObjectURL(obj) }
  }, [myPhoto, official])
  return url
}

/** Ajuste la hauteur d'une zone de texte à son contenu. */
function AutoArea({ value, onChange, style, testId }: { value: string; onChange: (v: string) => void; style?: React.CSSProperties; testId?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { const t = ref.current; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px' } }, [value])
  return <textarea data-testid={testId} ref={ref} rows={2} value={value} onChange={e => onChange(e.target.value)} style={{ ...area, ...style }} />
}

export function InfoSheet({ exerciseId }: { exerciseId: string }) {
  const st = useStore(s => s)
  const ex = exById(st, exerciseId)
  const [rest, setRest] = useState(ex ? mss(ex.rest) : '')
  const [alts, setAlts] = useState(ex ? ex.alternatives.join(' ; ') : '')
  const file = useRef<HTMLInputElement>(null)
  const photo = usePhoto(ex?.myPhoto ?? '', ex?.officialPhoto ?? '')
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [photo])
  if (!ex) return null
  const up = (p: Parameters<typeof updateExercise>[1]) => updateExercise(ex.id, p)
  const byName = (n: string) => st.exercises.find(e => !e.archived && e.name.toLowerCase() === n.trim().toLowerCase())

  return (
    <Sheet height={640} gap={14} padding="12px 20px 20px">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flex: 'none' }}>
        <span style={{ fontSize: 20, fontWeight: 800 }}>Infos machine</span>
        <button type="button" aria-label="Fermer" data-testid="close-info" onClick={closeSheet} style={{ width: 44, height: 44, borderRadius: 22, border: 0, padding: 0, color: '#1D1A26', background: '#FFEEDF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcClose /></button>
      </div>
      <div data-picture-slot style={{ position: 'relative', width: '100%', height: 220, flex: 'none', borderRadius: 26, background: '#FFEEDF', color: '#6B6679', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, overflow: 'hidden' }}>
        {photo && !broken ? <img src={photo} alt={ex.name} referrerPolicy="no-referrer" onError={() => setBroken(true)} style={{ width: '100%', height: '100%', objectFit: photo === ex.officialPhoto ? 'contain' : 'cover', background: '#fff' }} /> : 'Photo de la machine'}
        {/^https?:\/\//.test(ex.video ?? '') && (
          <a href={ex.video} target="_blank" rel="noopener noreferrer" data-testid="video-link" aria-label="Voir la vidéo"
            style={{ position: 'absolute', right: 10, bottom: 10, height: 44, padding: '0 16px 0 12px', borderRadius: 22, background: '#EE6100', color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 6, fontSize: 15, fontWeight: 700, textDecoration: 'none' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>Vidéo</a>
        )}
      </div>
      <input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={async e => {
        const f = e.target.files?.[0]
        e.target.value = ''
        if (f) await setMyPhoto(ex.id, await resizePhoto(f))
      }} />
      <button type="button" onClick={() => file.current?.click()} style={{ height: 48, flex: 'none', borderRadius: 30, border: '2px solid #E6DDD5', background: 'transparent', color: '#1D1A26', font: "700 15px 'Plus Jakarta Sans', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <IcCamera />Reprendre la photo</button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 'none' }}>
        <button className="hit" type="button" data-testid="status-pill" onClick={() => up({ status: ex.status === 'Confirmé' ? 'Probable' : 'Confirmé' })} style={{ padding: '6px 10px', borderRadius: 14, border: 0, background: ex.status === 'Confirmé' ? '#CDEFDD' : '#FFEEDF', color: ex.status === 'Confirmé' ? '#13804E' : '#6B6679', fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', flex: 'none' }}>
          {ex.status === 'Confirmé' ? 'Confirmé chez Basic-Fit' : 'Probable'}</button>
        <input aria-label="Équipement" value={ex.equipment} placeholder="Équipement" onChange={e => up({ equipment: e.target.value })} style={{ flex: 1, minWidth: 0, height: 44, border: 0, background: 'transparent', color: '#6B6679', fontSize: 13, fontWeight: 600, padding: 0 }} />
      </div>

      <label style={label}>CONSIGNE
        <AutoArea testId="technique" value={ex.technique} onChange={v => up({ technique: v })} />
      </label>
      {ex.lumbar && (
        <label style={{ ...label, color: '#C2364A' }}>ATTENTION LOMBAIRES
          <AutoArea testId="lumbar" value={ex.lumbar} onChange={v => up({ lumbar: v })} style={{ background: '#FDE8EA', border: '2px solid #F3C9CF', color: '#C2364A' }} />
        </label>
      )}
      <div style={label}>ALTERNATIVES
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {ex.alternatives.length === 0 && <span style={{ fontSize: 14, fontWeight: 500, letterSpacing: 0, color: '#6B6679' }}>Aucune</span>}
          {ex.alternatives.map(a => {
            const target = byName(a)
            return (
              <button key={a} className="hit" type="button" data-testid={'alt-' + a} disabled={!target} onClick={() => target && navigate({ name: 'exercise', id: target.id })}
                style={{ padding: '6px 10px', borderRadius: 14, border: 0, background: '#FFEEDF', color: target ? '#C24E00' : '#6B6679', fontSize: 13, fontWeight: 700, letterSpacing: 0, textDecoration: target ? 'underline' : 'none', textUnderlineOffset: 2 }}>{a}</button>
            )
          })}
        </div>
      </div>
      <label style={label}>RÉGLAGES
        <textarea rows={3} value={ex.settingsNote} onChange={e => up({ settingsNote: e.target.value })} style={area} />
      </label>
      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, color: '#1D1A26', flex: 'none' }}>Temps de repos
        <input data-testid="rest-input" value={rest} inputMode="text" onChange={e => { setRest(e.target.value); const v = parseMss(e.target.value); if (v > 0) up({ rest: v }) }} onBlur={() => setRest(mss(ex.rest))}
          style={{ width: 104, height: 54, borderRadius: 18, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 20, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box' }} />
      </label>
      <span style={{ fontSize: 13, color: '#6B6679', display: 'flex', alignItems: 'center', gap: 6, flex: 'none' }}><IcCheck size={14} color="#1DAE6B" />Enregistré automatiquement</span>

      <div style={{ height: 1, background: '#F2EDE8', flex: 'none' }} />
      <label style={label}>NOM
        <input value={ex.name} onChange={e => up({ name: e.target.value })} style={line} />
      </label>
      <label style={label}>MUSCLE
        <select value={ex.muscle} onChange={e => up({ muscle: e.target.value as Muscle })} style={line}>
          {MUSCLES.map(m => <option key={m}>{m}</option>)}
        </select>
      </label>
      {!ex.lumbar && (
        <label style={label}>AVERTISSEMENT LOMBAIRES
          <AutoArea value="" onChange={v => up({ lumbar: v })} />
        </label>
      )}
      <label style={label}>MODIFIER LES ALTERNATIVES (séparées par ;)
        <input value={alts} onChange={e => { setAlts(e.target.value); up({ alternatives: e.target.value.split(';').map(s => s.trim()).filter(Boolean) }) }} style={line} />
      </label>
      <label style={label}>URL DE LA PHOTO OFFICIELLE
        <input value={ex.officialPhoto} inputMode="url" onChange={e => up({ officialPhoto: e.target.value.trim() })} style={line} />
      </label>
      <label style={label}>LIEN VIDÉO (YouTube ou autre)
        <input data-testid="video-url" value={ex.video ?? ''} inputMode="url" placeholder="https://…" onChange={e => up({ video: e.target.value.trim() })} style={line} />
      </label>
      <button type="button" data-testid="delete-exercise" onClick={() => { if (confirm(`Supprimer ${ex.name} ?`)) { deleteExercise(ex.id); closeSheet(); if (st.route.name === 'exercise') navigate({ name: 'exercices' }, true) } }}
        style={{ height: 56, flex: 'none', borderRadius: 28, border: 0, background: '#FDE8EA', color: '#D13B4D', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 16, fontWeight: 700 }}>
        <IcTrash />Supprimer l'exercice</button>
    </Sheet>
  )
}
