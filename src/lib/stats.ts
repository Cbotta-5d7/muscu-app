import type { SeanceItem, Session, SetEntry } from '../types'
import type { State } from '../store'
import { epley } from './format'

export const best1RM = (sets: SetEntry[]) => sets.reduce((m, x) => Math.max(m, epley(x.kg, x.reps)), 0)
export const bestSet = (sets: SetEntry[]) => sets.reduce<SetEntry | null>((b, x) => (!b || epley(x.kg, x.reps) > epley(b.kg, b.reps) ? x : b), null)

/** Plan de la séance réalisée : éléments prévus de la séance fixe d'origine. */
export function planOf(s: State, sess: Session | null): SeanceItem[] {
  if (!sess?.seanceId) return []
  return s.seances.find(x => x.id === sess.seanceId)?.items ?? []
}

/** Séances passées (hors séance donnée) contenant l'exercice, la plus récente d'abord. */
export function exerciseHistory(s: State, exerciseId: string, excludeSessionId?: string) {
  const by = new Map<string, SetEntry[]>()
  for (const x of s.sets) {
    if (x.exerciseId !== exerciseId || x.sessionId === excludeSessionId) continue
    const a = by.get(x.sessionId) ?? []
    a.push(x)
    by.set(x.sessionId, a)
  }
  return [...by.entries()]
    .map(([sessionId, sets]) => ({ sessionId, sets: sets.sort((a, b) => a.ts - b.ts), ts: Math.min(...sets.map(z => z.ts)) }))
    .sort((a, b) => b.ts - a.ts)
}

/** Dernière série de l'exercice : aujourd'hui (séance en cours), sinon la dernière séance. */
export function lastSetOf(s: State, exerciseId: string) {
  let last: SetEntry | null = null
  for (const x of s.sets) if (x.exerciseId === exerciseId && (!last || x.ts > last.ts)) last = x
  return last
}

/** Records battus pendant une séance : nouveau meilleur 1RM d'un exercice déjà pratiqué. */
export function recordsOf(s: State, sess: Session) {
  const mine = s.sets.filter(x => x.sessionId === sess.id)
  const ids = [...new Set(mine.map(x => x.exerciseId))]
  const out: { exerciseId: string; set: SetEntry }[] = []
  for (const id of ids) {
    const before = s.sets.filter(x => x.exerciseId === id && x.ts < sess.start)
    if (!before.length) continue
    const cur = mine.filter(x => x.exerciseId === id)
    if (best1RM(cur) > best1RM(before) + 1e-9) out.push({ exerciseId: id, set: bestSet(cur)! })
  }
  return out
}

/** Exercices d'une séance réalisée : prévus (dans l'ordre) puis hors programme. */
export function sessionRows(s: State, sess: Session) {
  const plan = planOf(s, sess)
  const sets = s.sets.filter(x => x.sessionId === sess.id)
  const count = (id: string) => sets.filter(x => x.exerciseId === id).length
  const planned = new Set<string>()
  const rows: { exerciseId: string; done: number; planned: number; item?: SeanceItem }[] = []
  for (const it of plan) {
    if (planned.has(it.exerciseId)) continue
    planned.add(it.exerciseId)
    rows.push({ exerciseId: it.exerciseId, done: count(it.exerciseId), planned: it.sets, item: it })
  }
  const seen = new Set<string>()
  for (const x of [...sets].sort((a, b) => a.ts - b.ts)) {
    if (planned.has(x.exerciseId) || seen.has(x.exerciseId)) continue
    seen.add(x.exerciseId)
    rows.push({ exerciseId: x.exerciseId, done: count(x.exerciseId), planned: 0 })
  }
  return rows
}

/** Semaine en cours : du lundi 8 h au dimanche 23 h (heure du téléphone). Hors de cette plage : null. */
export function weekWindow(now = Date.now()): [number, number] | null {
  const d = new Date(now)
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7), 8)
  const end = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23)
  return now >= mon.getTime() && now < end.getTime() ? [mon.getTime(), end.getTime()] : null
}

/** Part des séries prévues d'une séance faites cette semaine (0 à 1). */
export function weekProgress(s: State, seanceId: string, now = Date.now()): number {
  const w = weekWindow(now)
  const seance = s.seances.find(x => x.id === seanceId)
  const total = seance ? seance.items.reduce((n, i) => n + i.sets, 0) : 0
  if (!w || !total) return 0
  const ids = new Set(s.sessions.filter(x => x.seanceId === seanceId).map(x => x.id))
  const week = s.sets.filter(x => ids.has(x.sessionId) && x.ts >= w[0] && x.ts < w[1])
  // Seules les séries des exercices prévus comptent, plafonnées au nombre prévu par exercice.
  const done = seance!.items.reduce((n, i) => n + Math.min(i.sets, week.filter(x => x.exerciseId === i.exerciseId).length), 0)
  return Math.min(1, done / total)
}

/** Séance terminée cette semaine (lundi 8 h - dimanche 23 h). */
export function weekDone(s: State, seanceId: string, now = Date.now()): boolean {
  const w = weekWindow(now)
  return !!w && s.sessions.some(x => x.seanceId === seanceId && x.end && x.start >= w[0] && x.start < w[1])
}
