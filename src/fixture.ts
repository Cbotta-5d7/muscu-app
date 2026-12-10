// Données de test identiques à celles de la maquette (captures de conformité visuelle).
// Activé par ?fixture=<état> ; aucune persistance ni synchronisation.
import { setState, type Route, type Sheet } from './store'
import type { Exercise, Muscle, Seance, SeanceItem, Session, SetEntry } from './types'
import { slug } from './seed'

const D = (s: string) => new Date(s).getTime()
const NOW = D('2026-12-10T18:00:00')

const EX: [string, Muscle, number][] = [
  ['Chest Press', 'Pectoraux', 150], ['Incline Chest Press', 'Pectoraux', 150], ['Pec Deck', 'Pectoraux', 90],
  ['Lat Pulldown', 'Dos', 150], ['Seated Row', 'Dos', 150], ['Back Extension', 'Dos', 90],
  ['Shoulder Press', 'Épaules', 150], ['Lateral Raise', 'Épaules', 90],
  ['Leg Press', 'Quadriceps', 180], ['Leg Extension', 'Quadriceps', 90],
  ['Triceps Pushdown', 'Triceps', 90], ['Abdominal Crunch', 'Abdominaux', 60],
  ['Biceps Curl', 'Biceps', 90], ['Hip Adductor', 'Adducteurs', 90], ['Seated Leg Curl', 'Ischio-jambiers', 90],
]
const exercises: Exercise[] = EX.map(([name, muscle, rest]) => ({
  id: slug(name), name, muscle, rest, equipment: 'Machine Matrix Aura', technique: '', alternatives: [], lumbar: '', status: 'Confirmé',
  officialPhoto: '', myPhoto: '', archived: false,
  settingsNote: name === 'Incline Chest Press' ? 'Siège cran 4, dossier cran 2.\nPoignées hautes, coudes sous les épaules.' : '',
}))

const it = (name: string, sets: number): SeanceItem => ({ exerciseId: slug(name), sets, repsMin: 8, repsMax: 12, rir: '1-2', note: '' })
const seances: Seance[] = [
  { id: 's1', name: 'Séance 1', title: 'Haut du corps', order: 0, items: [it('Chest Press', 4), it('Pec Deck', 3), it('Incline Chest Press', 3), it('Shoulder Press', 3), it('Lateral Raise', 3), it('Triceps Pushdown', 3)] },
  { id: 's2', name: 'Séance 2', title: 'Dos et biceps', order: 1, items: [it('Lat Pulldown', 3), it('Seated Row', 3), it('Back Extension', 3), it('Biceps Curl', 3), it('Lateral Raise', 3), it('Pec Deck', 2)] },
  { id: 's3', name: 'Séance 3', title: 'Jambes', order: 2, items: [it('Leg Press', 3), it('Leg Extension', 3), it('Seated Leg Curl', 3), it('Hip Adductor', 3), it('Abdominal Crunch', 3)] },
]

let n = 0
function session(seanceId: string | null, start: number, durMin: number | null, sets: [string, string[]][]) {
  const sess: Session = { id: 'x' + n++, seanceId, start, end: durMin === null ? null : start + durMin * 60000 }
  const out: SetEntry[] = []
  let t = start + 60000
  for (const [name, list] of sets) for (const s of list) {
    const [kg, reps] = s.split('×')
    out.push({ id: 'set' + n++, sessionId: sess.id, exerciseId: slug(name), kg: Number(kg.replace(',', '.')), reps: Number(reps), ts: (t += 120000) })
  }
  return { sess, out }
}

function past() {
  return [
    session('s1', D('2026-11-16T18:00:00'), 55, [['Incline Chest Press', ['47,5×10', '47,5×9', '47,5×8']]]),
    session('s1', D('2026-11-23T18:00:00'), 55, [['Incline Chest Press', ['47,5×10', '50×9', '50×8']]]),
    session('s1', D('2026-11-30T18:00:00'), 55, [['Incline Chest Press', ['50×10', '50×9', '50×9']]]),
    session('s3', D('2026-12-04T18:00:00'), 55, [['Leg Press', ['140×12', '160×10', '160×9']]]),
    session('s1', D('2026-12-07T18:00:00'), 58, [['Incline Chest Press', ['50×10', '52,5×9', '52,5×8']]]),
  ]
}

export function loadFixture(state: string) {
  n = 0
  const parts = past()
  let route: Route = { name: 'muscu' }
  let sheet: Sheet | null = null
  let rest = null
  const start = NOW - (42 * 60 + 18) * 1000
  const current = (extra: [string, string[]][]) => session('s1', start, null, extra)

  if (['main', 'serie', 'chrono', 'info', 'exercices'].includes(state)) {
    const inc = state === 'chrono' || state === 'info' ? ['50×10', '52,5×9', '52,5×9'] : ['50×10', '52,5×9']
    const c = current([['Chest Press', ['60×10', '65×8', '65×8', '65×7']], ['Pec Deck', ['40×12', '45×10', '45×10']], ['Incline Chest Press', inc], ['Abdominal Crunch', ['35×15']]])
    // L'ordre des séries est réaligné pour que la dernière soit celle de l'Incline Chest Press.
    const lastInc = c.out.filter(x => x.exerciseId === 'incline-chest-press').pop()!
    lastInc.ts = NOW - 42000
    parts.push(c)
    if (state !== 'serie') rest = { exerciseId: state === 'exercices' ? 'pec-deck' : 'incline-chest-press', setId: lastInc.id, startedAt: NOW - 42000, endsAt: NOW + (state === 'exercices' ? 52000 : 108000) }
    if (state === 'serie' || state === 'chrono') route = { name: 'exercise', id: 'incline-chest-press' }
    if (state === 'info') { route = { name: 'exercise', id: 'incline-chest-press' }; sheet = { kind: 'info', exerciseId: 'incline-chest-press' } }
    if (state === 'exercices') route = { name: 'exercices' }
  }
  if (state === 'resume') {
    const s = session('s1', NOW - (58 * 60 + 12) * 1000, 58.2, [['Chest Press', ['60×10', '65×8', '65×8', '65×7']], ['Pec Deck', ['40×12', '45×10', '45×10']], ['Incline Chest Press', ['50×10', '52,5×9', '52,5×9']], ['Shoulder Press', ['37,5×10', '40×10', '40×8']], ['Lateral Raise', ['10×15', '10×14', '10×12']], ['Triceps Pushdown', ['30×12', '30×11', '30×10']], ['Abdominal Crunch', ['35×15', '35×12']]])
    s.sess.end = NOW
    parts.push(session('s1', D('2026-11-02T18:00:00'), 50, [['Shoulder Press', ['37,5×10', '37,5×9']]]))
    parts.push(s)
    route = { name: 'resume', sessionId: s.sess.id }
  }
  if (state === 'historique' || state === 'edit') {
    parts.length = 0
    parts.push(session('s2', D('2026-12-04T18:00:00'), 55, [['Lat Pulldown', ['55×10', '60×8', '60×8']]]))
    parts.push(session('s3', D('2026-12-07T18:00:00'), 51, [['Leg Press', ['140×12', '160×10', '160×9']], ['Leg Extension', ['45×12', '50×10', '50×10']]]))
    parts.push(session('s1', D('2026-12-09T18:00:00'), 58, [['Chest Press', ['60×10', '65×8', '65×8', '65×7']], ['Incline Chest Press', ['50×10', '52,5×9', '52,5×9']], ['Shoulder Press', ['37,5×10', '40×10', '40×8']], ['Abdominal Crunch', ['35×15', '35×12']]]))
    route = { name: 'historique' }
    if (state === 'edit') { const s = parts[2].out[1]; sheet = { kind: 'editSet', setId: s.id } }
  }
  if (state === 'programme') route = { name: 'programme' }
  if (state === 'parametres') route = { name: 'parametres' }
  if (state === 'fini') { route = { name: 'exercise', id: 'incline-chest-press' } }

  setState({
    loaded: true, exercises, seances,
    sessions: parts.map(p => p.sess), sets: parts.flatMap(p => p.out),
    rest, restDone: state === 'fini' ? { mode: 'static', exerciseId: 'incline-chest-press', sound: false } : null,
    route, sheet, now: NOW,
    sync: { status: 'ok', pending: 0, lastSync: NOW - 120000 },
  })
  return route
}
