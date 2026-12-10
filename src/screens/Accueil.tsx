import { useStore, sortedSeances, startSession, navigate, type State } from '../store'
import { dayLong, dayMonth, minutes, plural } from '../lib/format'
import { recordsOf, weekProgress, weekDone } from '../lib/stats'
import { weekBg } from '../ui/WeekBar'
import type { Seance } from '../types'
import { C, SHADOW } from '../ui/tokens'
import { IcPlay, IcPlus, IcCheck } from '../ui/Icons'

const seriesCount = (s: Seance) => s.items.reduce((n, i) => n + i.sets, 0)
const label = (s: Seance) => `${s.name} · ${s.title}`

function lastDone(st: State, id: string) {
  const d = st.sessions.filter(x => x.seanceId === id && x.end).sort((a, b) => b.start - a.start)[0]
  return d ? d.start : null
}

export function Accueil() {
  const st = useStore(s => s)
  const seances = sortedSeances(st)
  const done = st.sessions.filter(x => x.end).sort((a, b) => b.start - a.start)
  const last = done[0]
  const lastFixed = done.find(x => x.seanceId && seances.some(z => z.id === x.seanceId))
  let nextIdx = 0
  if (lastFixed) nextIdx = (seances.findIndex(z => z.id === lastFixed.seanceId) + 1) % Math.max(1, seances.length)
  const next = seances[nextIdx]
  const others = seances.filter(s => s !== next)
  const go = (id: string | null) => { startSession(id); navigate({ name: 'muscu' }, true) }
  const lastSeance = last && st.seances.find(z => z.id === last.seanceId)
  const lastSets = last ? st.sets.filter(x => x.sessionId === last.id).length : 0
  const lastRecords = last ? recordsOf(st, last).length : 0
  return (
    <div className="noscroll" style={{ flex: 1, padding: '20px 16px 16px', display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0, overflowY: 'auto' }}>
      <h1 style={{ margin: '0 0 4px', fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em' }}>Démarrer une séance</h1>
      {next && (
        <a href="#" data-testid="start-next" onClick={e => { e.preventDefault(); go(next.id) }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 18, borderRadius: 30, background: weekDone(st, next.id) ? '#1DAE6B' : weekBg(weekProgress(st, next.id), '#EE6100', '#2F74F0'), color: '#FFFFFF', textDecoration: 'none', flex: 'none' }} data-week={Math.round(weekProgress(st, next.id) * 100)}>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.08em' }}>SUIVANTE</span>
            <span style={{ fontSize: 22, fontWeight: 800 }}>{weekDone(st, next.id) && <span data-testid={'done-' + next.name} style={{ display: 'inline-flex', verticalAlign: 'middle', marginRight: 6 }}><IcCheck size={20} /></span>}{label(next)}</span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{plural(next.items.length, 'exercice')} · {plural(seriesCount(next), 'série')}</span>
          </div>
          <span style={{ width: 60, height: 60, flex: 'none', borderRadius: 30, background: '#F7F4F1', color: '#EE6100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcPlay /></span>
        </a>
      )}
      {others.map(s => {
        const d = lastDone(st, s.id)
        return (
          <a key={s.id} href="#" data-testid={'start-' + s.name} onClick={e => { e.preventDefault(); go(s.id) }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 30, background: weekDone(st, s.id) ? '#CDEFDD' : weekBg(weekProgress(st, s.id), '#FFFFFF', '#C7DBFE'), textDecoration: 'none', flex: 'none' }} data-week={Math.round(weekProgress(st, s.id) * 100)}>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 18, fontWeight: 700 }}>{weekDone(st, s.id) && <span data-testid={'done-' + s.name} style={{ display: 'inline-flex', verticalAlign: 'middle', marginRight: 6, color: '#13804E' }}><IcCheck size={18} /></span>}{label(s)}</span>
              <span style={{ fontSize: 13, color: '#6B6679' }}>{plural(s.items.length, 'exercice')} · {plural(seriesCount(s), 'série')}{d ? ` · faite le ${dayMonth(d)}` : ''}</span>
            </div>
            <span style={{ width: 52, height: 52, flex: 'none', borderRadius: 26, background: '#FFEEDF', color: '#EE6100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcPlay size={20} /></span>
          </a>
        )
      })}
      <a href="#" data-testid="start-free" onClick={e => { e.preventDefault(); go(null) }} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 30, border: '2px dashed #E6DDD5', textDecoration: 'none', flex: 'none' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>Séance libre</span>
          <span style={{ fontSize: 13, color: '#6B6679' }}>Sans programme, tu choisis au fil de l'eau</span>
        </div>
        <span style={{ width: 52, height: 52, flex: 'none', borderRadius: 26, background: '#FFEEDF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcPlus size={20} /></span>
      </a>
      <div style={{ flex: 1 }} />
      {last && (
        <div style={{ background: '#FFFFFF', boxShadow: SHADOW, borderRadius: 26, padding: 16, display: 'flex', flexDirection: 'column', gap: 6, flex: 'none' }}>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: C.sub }}>DERNIÈRE SÉANCE</span>
          <span style={{ fontSize: 16, fontWeight: 700 }}>{lastSeance ? label(lastSeance) : 'Séance libre'}</span>
          <span style={{ fontSize: 14, color: '#6B6679' }}>{dayLong(last.start)} · {minutes((last.end ?? last.start) - last.start)} · {plural(lastSets, 'série')} · {plural(lastRecords, 'record')}</span>
        </div>
      )}
    </div>
  )
}
