import { MuscleIcon } from '../ui/MuscleIcon'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, activeSession, exById, navigate, openSheet, addSet, addRest, deleteSet, deleteSets, restFinished, stopRest, type State } from '../store'
import { fmtKg, parseNum, mss, dayMonth } from '../lib/format'
import { exerciseHistory, lastSetOf, planOf, suggest } from '../lib/stats'
import { unlockAudio } from '../lib/device'
import { FillCard } from '../ui/FillCard'
import { NumField } from '../ui/NumField'
import { LumbarPill } from '../ui/Pill'
import { SHADOW } from '../ui/tokens'
import { IcBack, IcInfo, IcClose, IcCheck, IcSkip, IcUndo, IcStop } from '../ui/Icons'
import type { Exercise, SetEntry } from '../types'
import { usePhoto } from './InfoSheet'

const capsS = { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6B6679' } as const

export function Exercise({ id }: { id: string }) {
  const st = useStore(s => s)
  const ex = exById(st, id)
  const sess = activeSession(st)
  const item = planOf(st, sess).find(i => i.exerciseId === id)
  const today = sess ? st.sets.filter(x => x.sessionId === sess.id && x.exerciseId === id).sort((a, b) => a.ts - b.ts) : []
  const resting = st.rest?.exerciseId === id ? st.rest : null
  const last = lastSetOf(st, id)

  const [kg, setKg] = useState('')
  const [reps, setReps] = useState('')
  const advice = ex ? suggest(st, id, ex.name, item?.repsMin ?? 8, item?.repsMax ?? 12, sess?.id) : null
  const initFor = useRef<string | null>(null)
  useEffect(() => {
    if (initFor.current === id) return
    initFor.current = id
    // Première série du jour : champs préremplis avec le conseil ; ensuite, avec la dernière série.
    const first = !today.length && advice
    setKg(first ? fmtKg(advice.kg) : last ? fmtKg(last.kg) : '')
    setReps(first ? String(advice.reps) : last ? String(last.reps) : '')
  }, [id, last]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!ex) return <div style={{ padding: 16 }}>Exercice introuvable</div>

  const done = today.length
  const planned = item?.sets ?? 0
  const extra = planned === 0
  const full = !extra && done >= planned
  const kgN = parseNum(kg)
  const repsN = parseInt(reps, 10)
  const valid = Number.isFinite(kgN) && kgN >= 0 && repsN > 0

  const validate = () => {
    if (!valid) return
    unlockAudio()
    addSet(id, Math.round(kgN * 100) / 100, repsN)
  }
  const cancelExercise = () => {
    if (done && !window.confirm(`Annuler l'exercice ? ${done === 1 ? 'La série du jour sera effacée' : `Les ${done} séries du jour seront effacées`}.`)) return
    if (done) deleteSets(today.map(s => s.id))
    navigate({ name: 'muscu' })
  }
  const cancelSet = () => {
    if (!resting) return
    const s = st.sets.find(x => x.id === resting.setId)
    if (s) { setKg(fmtKg(s.kg)); setReps(String(s.reps)) }
    deleteSet(resting.setId)
    stopRest()
  }

  let title: string
  if (resting && full) title = 'Exercice terminé'
  else if (extra) title = `Série ${done + 1}`
  else title = `Série ${done + 1} sur ${planned}`
  const titleColor = full ? '#13804E' : '#1D1A26'
  const fill = extra ? '#DCE8FE' : full ? '#CDEFDD' : '#FFE0C7'
  const pct = extra ? (done ? 100 : 0) : (done / planned) * 100
  const count = extra ? `${done} série${done > 1 ? 's' : ''}` : `${done}/${planned}`
  const countColor = full ? '#13804E' : extra ? '#2F74F0' : '#1D1A26'
  const prev = exerciseHistory(st, id, sess?.id)[0]
  const prevLine = prev ? `Dernière fois (${dayMonth(prev.ts)}) : ${prev.sets.map(x => `${fmtKg(x.kg)}×${x.reps}`).join(' · ')}` : ''
  const rir = item?.rir ?? '1-2'
  const tip = advice
    ? `Conseil du jour : ${fmtKg(advice.kg)} kg × ${advice.reps} reps, à ${rir} rép. de l'échec (${advice.why}).`
    : `Conseil : prends une charge qui te permet ${item?.repsMin ?? 8} à ${item?.repsMax ?? 12} reps à ${rir} rép. de l'échec.`
  const objective = item ? `Objectif ${item.repsMin}-${item.repsMax} reps · RIR ${item.rir}${item.note ? ' · ' + item.note : ''}` : ''

  return (
    <div className="noscroll" data-testid="exercise-screen" style={{ flex: 1, padding: '12px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
        <button type="button" aria-label="Retour à la séance" onClick={() => navigate({ name: 'muscu' })} style={{ width: 44, height: 44, borderRadius: 22, background: '#FFFFFF', border: 0, padding: 0, color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><IcBack /></button>
        <MachineThumb ex={ex} onOpen={() => openSheet({ kind: 'info', exerciseId: id })} />
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span data-testid="exercise-name" style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.01em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.name}</span>
            {ex.lumbar && <LumbarPill onClick={() => openSheet({ kind: 'info', exerciseId: id })} />}
          </span>
          <span style={{ fontSize: 13, color: '#6B6679' }}>{ex.muscle}</span>
        </div>
        <button type="button" aria-label="Infos machine" data-testid="info-btn" onClick={() => openSheet({ kind: 'info', exerciseId: id })} style={{ width: 44, height: 44, borderRadius: 22, background: '#FFFFFF', border: 0, padding: 0, color: '#2F74F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><IcInfo /></button>
      </div>

      <FillCard testId="series-card" pct={pct} fill={fill} style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 22, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 'none' }}>
        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 800 }}><span data-testid="series-title" style={{ color: titleColor }}>{title}</span><span style={{ color: countColor, fontVariantNumeric: 'tabular-nums' }}>{count}</span></div>
          {objective && <span data-testid="objective" style={{ fontSize: 13, fontWeight: 500, color: '#6B6679' }}>{objective}</span>}
          {prevLine && <span data-testid="prev-sets" style={{ fontSize: 13, fontWeight: 600, color: '#1D1A26', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{prevLine}</span>}
          {tip && <span data-testid="tip" style={{ fontSize: 12, fontWeight: 500, color: '#2F74F0' }}>{tip}</span>}
        </div>
        {today.length > 0 && <Pills sets={today} resting={!!resting} color={full ? '#13804E' : extra ? '#2F74F0' : '#C24E00'} />}
      </FillCard>

      {resting ? (
        <RestCard st={st} done={done} onCancel={cancelSet} />
      ) : (
        <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 30, padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 'none' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <NumField label="KG" value={kg} onChange={setKg} decimal testId="kg" />
            <NumField label="RÉPÉTITIONS" value={reps} onChange={setReps} testId="reps" />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" data-testid="cancel" onClick={cancelExercise} style={{ width: 112, height: 60, flex: 'none', borderRadius: 30, border: '2px solid #F3C9CF', background: 'transparent', color: '#C2364A', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 15, fontWeight: 700 }}>
              <IcClose size={16} w={2.8} />Annuler</button>
            <button type="button" data-testid="validate" disabled={!valid} onClick={validate} style={{ flex: 1, height: 60, borderRadius: 30, border: 0, background: '#EE6100', opacity: valid ? 1 : 0.5, color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 18, fontWeight: 800 }}>
              <IcCheck size={22} w={2.8} />Valider la série</button>
          </div>
        </div>
      )}

      <Curve st={st} id={id} sessionId={sess?.id} today={today} finished={full} />
    </div>
  )
}

function Pills({ sets, resting, color }: { sets: SetEntry[]; resting: boolean; color: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollTo({ left: 9999 }) }, [sets.length])
  return (
    <div ref={ref} className="noscroll" style={{ position: 'relative', display: 'flex', gap: 6, overflowX: 'auto', padding: '8px 3px', margin: '-8px -3px' }}>
      {sets.map((s, i) => {
        const lastOne = resting && i === sets.length - 1
        return (
          <button key={s.id} type="button" className="hit" data-testid="today-set" aria-label={`Modifier la série ${i + 1}`} onClick={() => openSheet({ kind: 'editSet', setId: s.id })} style={{ border: 0, margin: 0, padding: resting ? '5px 9px' : '5px 10px', borderRadius: 14, background: lastOne ? '#FFFFFF' : 'rgba(255,255,255,0.8)', color: lastOne ? color : '#1D1A26', fontSize: 13, fontWeight: lastOne ? 700 : 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', flex: 'none' }}>
            S{i + 1} · {fmtKg(s.kg)}{resting ? '' : ' kg'} × {s.reps}
          </button>
        )
      })}
    </div>
  )
}

function RestCard({ st, done, onCancel }: { st: State; done: number; onCancel: () => void }) {
  const r = st.rest!
  const left = Math.max(0, (r.endsAt - st.now) / 1000)
  const frac = Math.max(0, Math.min(1, (r.endsAt - st.now) / (r.endsAt - r.startedAt)))
  return (
    <div data-testid="rest-card" style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 30, padding: 16, display: 'flex', alignItems: 'center', gap: 16, flex: 'none' }}>
      <div style={{ position: 'relative', width: 132, height: 132, flex: 'none' }}>
        <svg width="132" height="132" viewBox="0 0 132 132" aria-hidden="true">
          <circle cx="66" cy="66" r="58" fill="none" stroke="#ECE5DE" strokeWidth="10" />
          {frac > 0 && <circle cx="66" cy="66" r="58" fill="none" stroke="#EE6100" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${frac * 365} 365`} transform="rotate(-90 66 66)" />}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <span data-testid="rest-left" style={{ fontSize: 38, fontWeight: 800, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{mss(left)}</span>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#6B6679', letterSpacing: '0.08em', marginTop: 4 }}>REPOS</span>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" data-testid="plus30" onClick={() => addRest(30)} style={{ flex: 1, height: 52, borderRadius: 26, border: '2px solid #E6DDD5', background: 'transparent', color: '#1D1A26', font: "700 16px 'Plus Jakarta Sans', sans-serif" }}>+30 s</button>
          <button type="button" data-testid="stop-rest" aria-label="Arrêter le chrono" onClick={stopRest} style={{ flex: 1, height: 52, borderRadius: 26, border: '2px solid #E6DDD5', background: 'transparent', color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, font: "700 15px 'Plus Jakarta Sans', sans-serif" }}><IcStop size={14} />Stop</button>
        </div>
        <button type="button" data-testid="skip" onClick={() => restFinished('flash', false)} style={{ height: 52, borderRadius: 26, border: 0, background: '#FFEEDF', color: '#1D1A26', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 16 }}>Passer
          <IcSkip /></button>
        <button type="button" data-testid="cancel-set" onClick={onCancel} style={{ height: 36, border: 0, background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 14, fontWeight: 700, color: '#C2364A' }}>
          <IcUndo />Annuler la série {done}</button>
      </div>
    </div>
  )
}

/** Force estimée : charge max pour 1 répétition (formule d'Epley), calculée sur la meilleure série de la séance.
 *  Plus de poids avec un peu moins de répétitions compte comme un progrès. */
const bestE1rm = (sets: SetEntry[]) => Math.max(...sets.map(x => x.kg * (1 + x.reps / 30)))

const XS = [15, 88, 161, 234, 307]

function Curve({ st, id, sessionId, today, finished }: { st: State; id: string; sessionId?: string; today: SetEntry[]; finished: boolean }) {
  const hist = useMemo(() => exerciseHistory(st, id, sessionId), [st.sets, id, sessionId]) // eslint-disable-line react-hooks/exhaustive-deps
  const past = hist.slice(0, 4).reverse()
  const pastVals = past.map(h => bestE1rm(h.sets))
  const todayVal = today.length ? bestE1rm(today) : null
  const prev = pastVals.length ? pastVals[pastVals.length - 1] : null
  const all = [...pastVals, ...(todayVal !== null ? [todayVal] : [])]
  const min = Math.min(...all), max = Math.max(...all)
  const y = (v: number) => (max - min < 1e-9 ? 40 : 64 - ((v - min) / (max - min)) * 52)
  const offset = 4 - past.length
  const pts = pastVals.map((v, i) => [XS[offset + i], y(v)] as const)
  const up = todayVal !== null && prev !== null ? todayVal >= prev : true
  const tc = up ? '#1DAE6B' : '#C2364A'
  const shown = todayVal ?? prev
  const delta = todayVal !== null && prev ? ((todayVal - prev) / prev) * 100 : null
  const labels = [...Array(offset).fill(''), ...past.map(h => dayMonth(h.ts))]
  return (
    <>
      <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8, flex: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={capsS}>FORCE ESTIMÉE (1 RÉP. MAX)</span>
          <span data-testid="rm" style={{ fontSize: 18, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{shown !== null ? `${fmtKg(Math.round(shown * 2) / 2)} kg` : '–'}{delta !== null && <> <span data-testid="rm-delta" style={{ fontSize: 13, color: tc }}>{delta >= 0 ? '+' : '-'}{fmtKg(Math.abs(Math.round(delta * 10) / 10))} %</span></>}</span>
        </div>
        <svg width="100%" height="84" viewBox="0 0 326 84" preserveAspectRatio="none" role="img" aria-label="Courbe de la force estimée sur les 4 dernières séances" style={{ display: 'block' }}>
          <line x1="0" y1="78" x2="326" y2="78" stroke="#ECE5DE" />
          {pts.length > 1 && <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#CFC5BC" strokeWidth="2.5" strokeLinejoin="round" />}
          {todayVal !== null && pts.length > 0 && <polyline points={`${pts[pts.length - 1].join(',')} 307,${y(todayVal)}`} fill="none" stroke={tc} strokeWidth="3" strokeDasharray={finished ? undefined : '5 4'} />}
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#CFC5BC" />)}
          {todayVal !== null && <circle data-testid="today-dot" cx="307" cy={y(todayVal)} r="6" fill={tc} />}
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6B6679' }}>{labels.map((l, i) => <span key={i}>{l}</span>)}<span style={{ color: tc, fontWeight: 700 }}>Auj.</span></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 'none' }}>
        <span style={{ ...capsS, marginBottom: 4 }}>4 DERNIÈRES SÉANCES</span>
        {hist.slice(0, 4).map(h => (
          <div key={h.sessionId} style={{ display: 'flex', gap: 12, fontSize: 13, padding: '5px 0', borderBottom: '1px solid #EEE8E2' }}>
            <span style={{ width: 52, color: '#6B6679', flex: 'none' }}>{dayMonth(h.ts)}</span>
            <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{h.sets.map(s => `${fmtKg(s.kg)}×${s.reps}`).join(' · ')}</span>
          </div>
        ))}
      </div>
    </>
  )
}

/** Miniature de la machine (photo perso, sinon officielle) ; à défaut, l'icône du muscle. Touche : fiche infos. */
function MachineThumb({ ex, onOpen }: { ex: Exercise; onOpen: () => void }) {
  const photo = usePhoto(ex.myPhoto, ex.officialPhoto)
  const [broken, setBroken] = useState(false)
  useEffect(() => setBroken(false), [photo])
  if (!photo || broken) return <MuscleIcon muscle={ex.muscle} size={40} bg="#FFFFFF" />
  return (
    <button type="button" aria-label="Photo de la machine" data-testid="machine-thumb" onClick={onOpen} style={{ width: 52, height: 52, flex: 'none', borderRadius: 14, border: 0, padding: 0, overflow: 'hidden', background: '#FFFFFF', boxShadow: SHADOW }}>
      <img src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} style={{ width: '100%', height: '100%', objectFit: photo === ex.officialPhoto ? 'contain' : 'cover', display: 'block' }} />
    </button>
  )
}
