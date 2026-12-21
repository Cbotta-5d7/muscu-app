import type { SeanceItem, Session, SetEntry } from '../types'
import type { State } from '../store'
import { epley } from './format'

export const best1RM = (sets: SetEntry[]) => sets.reduce((m, x) => Math.max(m, epley(x.kg, x.reps)), 0)
export const bestSet = (sets: SetEntry[]) => sets.reduce<SetEntry | null>((b, x) => (!b || epley(x.kg, x.reps) > epley(b.kg, b.reps) ? x : b), null)

/** Plan de la séance réalisée : éléments prévus de la séance fixe d'origine. */
export function planOf(s: State, sess: Session | null): SeanceItem[] {
  if (!sess) return []
  const base = sess.seanceId ? s.seances.find(x => x.id === sess.seanceId)?.items ?? [] : []
  const removed = new Set(sess.removed ?? [])
  const plan = [...base.filter(i => !removed.has(i.exerciseId)), ...(sess.added ?? []).filter(i => !removed.has(i.exerciseId))]
  // Exercice fait pendant la séance sans y avoir été ajouté (ancienne version de l'appli) : compté comme ajouté.
  const inPlan = new Set(plan.map(i => i.exerciseId))
  for (const x of s.sets.filter(y => y.sessionId === sess.id).sort((a, b) => a.ts - b.ts)) {
    if (inPlan.has(x.exerciseId) || removed.has(x.exerciseId)) continue
    inPlan.add(x.exerciseId)
    const tpl = s.seances.flatMap(y => y.items).find(i => i.exerciseId === x.exerciseId)
    plan.push(tpl ? { ...tpl } : { exerciseId: x.exerciseId, sets: 3, repsMin: 8, repsMax: 12, rir: '1-2', note: '' })
  }
  return plan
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
  if (!w || !seance) return 0
  const mine = s.sessions.filter(x => x.seanceId === seanceId)
  // Plan de la dernière séance de la semaine (avec ses ajouts et retraits), sinon le programme.
  const latest = mine.filter(x => x.start >= w[0] && x.start < w[1]).sort((a, b) => b.start - a.start)[0]
  const items = latest ? planOf(s, latest) : seance.items
  const total = items.reduce((n, i) => n + i.sets, 0)
  if (!total) return 0
  const ids = new Set(mine.map(x => x.id))
  const week = s.sets.filter(x => ids.has(x.sessionId) && x.ts >= w[0] && x.ts < w[1])
  // Seules les séries des exercices prévus comptent, plafonnées au nombre prévu par exercice.
  const done = items.reduce((n, i) => n + Math.min(i.sets, week.filter(x => x.exerciseId === i.exerciseId).length), 0)
  return Math.min(1, done / total)
}

/** Séance terminée cette semaine (lundi 8 h - dimanche 23 h). */
export function weekDone(s: State, seanceId: string, now = Date.now()): boolean {
  const w = weekWindow(now)
  return !!w && s.sessions.some(x => x.seanceId === seanceId && x.end && x.start >= w[0] && x.start < w[1])
}

export interface Suggestion { kg: number; reps: number; why: string }

/** Pas d'ajout de charge : 2 kg en haltères, sinon environ 5 % arrondis à 2,5 kg (au moins 2,5 kg). */
function step(name: string, kg: number) {
  if (/dumbbell/i.test(name)) return 2
  return Math.max(2.5, Math.round((kg * 0.05) / 2.5) * 2.5)
}

/** Conseil de charge et de répétitions (double progression), d'après la dernière séance de l'exercice. */
export function suggest(s: State, exerciseId: string, name: string, min: number, max: number, excludeSessionId?: string): Suggestion | null {
  const prev = exerciseHistory(s, exerciseId, excludeSessionId)[0]
  if (!prev) return null
  const w = Math.max(...prev.sets.map(x => x.kg))
  const atW = prev.sets.filter(x => x.kg === w).map(x => x.reps)
  const low = Math.min(...atW), best = Math.max(...atW)
  const inc = step(name, w)
  if (low >= max) return { kg: w + inc, reps: min, why: `toutes tes séries à ${max} reps ou plus la dernière fois : +${String(inc).replace('.', ',')} kg` }
  if (best < min - 1 && w - inc > 0) return { kg: w - inc, reps: min, why: `moins de ${min} reps la dernière fois : charge un peu plus légère` }
  const reps = Math.min(max, Math.max(min, low + 1))
  return { kg: w, reps, why: `même charge, vise 1 rép. de plus que ta plus faible série (${low})` }
}
