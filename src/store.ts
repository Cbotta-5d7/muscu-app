import { useSyncExternalStore } from 'react'
import type { DataKey, Exercise, RestState, Seance, SeanceItem, Session, SetEntry, Settings } from './types'
import { kvGet, kvSet, photoSet } from './lib/db'
import { OLD_SESSIONS, OLD_SETS } from './importAncien'
import { seedExercises, seedSeances, OFFICIAL_PHOTOS, VIDEOS } from './seed'
import { uid } from './lib/format'
import { sync } from './lib/sync'
import { armAlarm, disarmAlarm } from './lib/device'

export type Route =
  | { name: 'muscu' }
  | { name: 'exercise'; id: string }
  | { name: 'resume'; sessionId: string }
  | { name: 'programme'; seanceId?: string }
  | { name: 'parametres' }
  | { name: 'exercices' }
  | { name: 'historique' }

export type Sheet =
  | { kind: 'info'; exerciseId: string }
  | { kind: 'editSet'; setId: string }
  | { kind: 'editItem'; seanceId: string; index: number }
  | { kind: 'picker'; mode: 'session' | 'programme'; seanceId?: string }
  | { kind: 'newExercise' }

export interface SyncState { status: 'ok' | 'pending' | 'error' | 'off'; pending: number; lastSync: number | null; error?: string }

export interface State {
  loaded: boolean
  exercises: Exercise[]
  seances: Seance[]
  sessions: Session[]
  sets: SetEntry[]
  updatedAt: Record<DataKey, number>
  settings: Settings
  rest: RestState | null
  /** Repos terminé à afficher : 'flash' (clignote 2 s puis revient) ou 'static' (au retour dans l'appli). */
  restDone: null | { mode: 'flash' | 'static'; exerciseId: string; sound: boolean }
  route: Route
  sheet: Sheet | null
  sync: SyncState
  now: number
}

const DEFAULT_SETTINGS: Settings = { defaultRest: 150, beep: true, autoClose: true, token: '', repo: 'Cbotta-5d7/muscu-data' }

let state: State = {
  loaded: false, exercises: [], seances: [], sessions: [], sets: [],
  updatedAt: { exercises: 0, seances: 0, sessions: 0, sets: 0 },
  settings: DEFAULT_SETTINGS, rest: null, restDone: null,
  route: { name: 'muscu' }, sheet: null,
  sync: { status: 'off', pending: 0, lastSync: null }, now: Date.now(),
}
const listeners = new Set<() => void>()
export const getState = () => state
export const setState = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  listeners.forEach(l => l())
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}

/** Mode maquette (captures de conformité) : aucune persistance ni synchronisation. */
export const isFixture = () => new URLSearchParams(location.search).has('fixture')

// ---------- Persistance ----------
async function persist(keys: DataKey[]) {
  const now = Date.now()
  const upd = { ...state.updatedAt }
  keys.forEach(k => (upd[k] = now))
  setState({ updatedAt: upd })
  if (isFixture()) return
  await Promise.all(keys.map(k => kvSet(k, { updatedAt: now, items: state[k] })))
  keys.forEach(k => sync.enqueue(`${k}.json`))
}
function commit<K extends DataKey>(key: K, items: State[K]) {
  setState({ [key]: items } as Partial<State>)
  void persist([key])
}
/** Changement fait par une migration : si l'utilisateur n'a jamais modifié ces données (date 0), on garde la date 0
 *  pour qu'un appareil neuf n'écrase pas le dépôt ; sinon c'est un enregistrement normal. */
function migCommit<K extends DataKey>(key: K, items: State[K]) {
  if (state.updatedAt[key]) return commit(key, items)
  setState({ [key]: items } as Partial<State>)
  if (!isFixture()) void kvSet(key, { updatedAt: 0, items })
}
const saveLocal = (k: 'settings' | 'rest', v: unknown) => { if (!isFixture()) void kvSet(k, v) }

export async function loadAll() {
  const keys: DataKey[] = ['exercises', 'seances', 'sessions', 'sets']
  const files = await Promise.all(keys.map(k => kvGet<{ updatedAt: number; items: unknown[] }>(k)))
  const patch: Partial<State> = { updatedAt: { ...state.updatedAt } }
  const seed: Record<DataKey, () => unknown[]> = { exercises: seedExercises, seances: seedSeances, sessions: () => [], sets: () => [] }
  keys.forEach((k, i) => {
    const f = files[i]
    // Données initiales : updatedAt = 0, pour que le dépôt l'emporte s'il contient déjà des données.
    ;(patch as Record<string, unknown>)[k] = f ? f.items : seed[k]()
    patch.updatedAt![k] = f ? f.updatedAt : 0
  })
  patch.settings = { ...DEFAULT_SETTINGS, ...(await kvGet<Settings>('settings')) }
  patch.rest = (await kvGet<RestState | null>('rest')) ?? null
  setState({ ...patch, loaded: true })
  if (!files[0]) await Promise.all(keys.map(k => kvSet(k, { updatedAt: 0, items: state[k] })))
  // Une seule fois : photos ajoutées après la première installation, sur les exercices sans photo.
  if (files[0] && !(await kvGet('photosV2'))) {
    const byName = new Map(Object.entries(OFFICIAL_PHOTOS))
    if (state.exercises.some(e => (!e.officialPhoto || /wikimedia\.org/.test(e.officialPhoto)) && byName.has(e.name)))
      migCommit('exercises', state.exercises.map(e => ((!e.officialPhoto || /wikimedia\.org/.test(e.officialPhoto)) && byName.has(e.name) ? { ...e, officialPhoto: byName.get(e.name)! } : e)))
    await kvSet('photosV2', true)
  }
  // Une seule fois : photos du catalogue Matrix pour les machines.
  if (files[0] && !(await kvGet('photosV3'))) {
    const byName = new Map(Object.entries(OFFICIAL_PHOTOS))
    const old = (e: Exercise) => (!e.officialPhoto || /wikimedia\.org/.test(e.officialPhoto)) && /jhtbrand/.test(byName.get(e.name) ?? '')
    if (state.exercises.some(old)) migCommit('exercises', state.exercises.map(e => (old(e) ? { ...e, officialPhoto: byName.get(e.name)! } : e)))
    await kvSet('photosV3', true)
  }
  // Une seule fois : liens vidéo par défaut.
  if (files[0] && !(await kvGet('videosV1'))) {
    if (state.exercises.some(e => !e.video && VIDEOS[e.name])) migCommit('exercises', state.exercises.map(e => (!e.video && VIDEOS[e.name] ? { ...e, video: VIDEOS[e.name] } : e)))
    await kvSet('videosV1', true)
  }
  // Une seule fois : banc couché guidé (Lying Chest Press) à la place du Chest Press (Séance 1) et du Dumbbell Bench Press (Séance 3).
  if (files[0] && !(await kvGet('progV3'))) {
    const ex = seedExercises().find(e => e.id === 'lying-chest-press')!
    if (!state.exercises.some(e => e.id === ex.id)) migCommit('exercises', [...state.exercises, ex])
    const swap: Record<string, [string, number, number]> = { 'seance-1': ['chest-press', 6, 10], 'seance-3': ['dumbbell-bench-press', 8, 12] }
    if (state.seances.some(s => swap[s.id] && s.items.some(i => i.exerciseId === swap[s.id][0])))
      migCommit('seances', state.seances.map(s => {
        const w = swap[s.id]
        return w ? { ...s, items: s.items.map(i => (i.exerciseId === w[0] ? { ...i, exerciseId: ex.id, sets: 4, repsMin: w[1], repsMax: w[2] } : i)) } : s
      }))
    await kvSet('progV3', true)
  }
  // Une seule fois : programme mardi / mercredi / vendredi (poussée + jambes, tirage, complète légère).
  if (files[0] && !(await kvGet('progV4'))) {
    const seeds = new Map(seedSeances().map(s => [s.id, s]))
    migCommit('seances', state.seances.map(s => (seeds.has(s.id) ? { ...s, title: seeds.get(s.id)!.title, items: seeds.get(s.id)!.items } : s)))
    await kvSet('progV4', true)
  }
  // Une seule fois : séance 3 en alternance pecs/dos et biceps/triceps.
  if (files[0] && !(await kvGet('progV5'))) {
    const s3 = seedSeances().find(s => s.id === 'seance-3')!
    const note = new Map(s3.items.map(i => [i.exerciseId, i.note]))
    migCommit('seances', state.seances.map(s => (s.id === 'seance-3' ? { ...s, items: s.items.map(i => (note.has(i.exerciseId) ? { ...i, note: note.get(i.exerciseId)! } : i)) } : s)))
    await kvSet('progV5', true)
  }
  // Une seule fois : Shoulder Press ajouté à la séance 1.
  if (files[0] && !(await kvGet('progV6'))) {
    const s1 = seedSeances().find(s => s.id === 'seance-1')!
    migCommit('seances', state.seances.map(s => (s.id === 'seance-1' ? { ...s, items: s1.items } : s)))
    await kvSet('progV6', true)
  }
  // Une seule fois : fourchettes de répétitions resserrées (8-10 / 10-12 / 12-15).
  if (files[0] && !(await kvGet('progV7'))) {
    const seeds = new Map(seedSeances().map(s => [s.id, s]))
    migCommit('seances', state.seances.map(s => {
      const ref = seeds.get(s.id)
      if (!ref) return s
      return { ...s, items: s.items.map(i => { const r = ref.items.find(x => x.exerciseId === i.exerciseId); return r ? { ...i, repsMin: r.repsMin, repsMax: r.repsMax } : i }) }
    }))
    await kvSet('progV7', true)
  }
  // Une seule fois : position des mains précisée pour les tirages.
  if (files[0] && !(await kvGet('progV8'))) {
    const seeds = new Map(seedSeances().map(s => [s.id, s]))
    migCommit('seances', state.seances.map(s => {
      const ref = seeds.get(s.id)
      if (!ref) return s
      return { ...s, items: s.items.map(i => { const r = ref.items.find(x => x.exerciseId === i.exerciseId); return r && r.note ? { ...i, note: r.note } : i }) }
    }))
    await kvSet('progV8', true)
  }
  // Une seule fois : Seated Row = rowing à disques poitrine appuyée (pas la machine à taquet).
  if (files[0] && !(await kvGet('exV1'))) {
    const ref = seedExercises().find(e => e.id === 'seated-row')!
    migCommit('exercises', state.exercises.map(e => (e.id === 'seated-row' ? { ...e, equipment: ref.equipment, officialPhoto: /aa15e4179c5d/.test(e.officialPhoto) ? ref.officialPhoto : e.officialPhoto } : e)))
    await kvSet('exV1', true)
  }
  // Une seule fois : curl haltères assis à la place de la machine à curl.
  if (files[0] && !(await kvGet('progV9'))) {
    const ref = seedSeances().find(s => s.id === 'seance-2')!.items.find(i => i.exerciseId === 'seated-dumbbell-curl')!
    migCommit('seances', state.seances.map(s => (s.id === 'seance-2' ? { ...s, items: s.items.map(i => (i.exerciseId === 'biceps-curl' ? { ...ref } : i)) } : s)))
    await kvSet('progV9', true)
  }
  // Une seule fois : dernière séance de chaque exercice reprise de l'ancienne appli.
  if (files[0] && !(await kvGet('importV1'))) {
    if (!state.sessions.some(x => x.id.startsWith('old-'))) {
      migCommit('sessions', [...OLD_SESSIONS, ...state.sessions])
      migCommit('sets', [...OLD_SETS, ...state.sets])
    }
    await kvSet('importV1', true)
  }
  // Une seule fois : repos du Rear Delt Fly porté à 90 s (au-delà de 60 s, léger gain de muscle).
  if (files[0] && !(await kvGet('restV1'))) {
    if (state.exercises.some(e => e.id === 'rear-delt-fly' && e.rest < 90)) migCommit('exercises', state.exercises.map(e => (e.id === 'rear-delt-fly' && e.rest < 90 ? { ...e, rest: 90 } : e)))
    await kvSet('restV1', true)
  }
}

/** Remplace un type de données par la version du dépôt (synchronisation). */
export async function applyRemote(key: DataKey, file: { updatedAt: number; items: unknown[] }) {
  setState(s => ({ [key]: file.items, updatedAt: { ...s.updatedAt, [key]: file.updatedAt } }) as Partial<State>)
  await kvSet(key, file)
}

// ---------- Navigation ----------
/** Dernière vue de l'onglet Muscu (séance ou exercice), pour y revenir depuis un autre onglet. */
let lastMuscu: Route = { name: 'muscu' }
export function muscuTarget(): Route {
  if (lastMuscu.name === 'exercise' && activeSession(state) && exById(state, lastMuscu.id)) return lastMuscu
  return { name: 'muscu' }
}
export function navigate(route: Route, replace = false) {
  if (route.name === 'muscu' || route.name === 'exercise') lastMuscu = route
  setState({ route, sheet: null })
  const h = '#' + route.name + ('id' in route ? '/' + route.id : '') + ('sessionId' in route ? '/' + route.sessionId : '')
  if (replace) history.replaceState(route, '', h)
  else history.pushState(route, '', h)
}
export const openSheet = (sheet: Sheet) => setState({ sheet })
export const closeSheet = () => setState({ sheet: null })
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', e => {
    if (state.sheet) { setState({ sheet: null }); return }
    setState({ route: (e.state as Route) ?? { name: 'muscu' } })
  })
}

// ---------- Sélecteurs ----------
export const activeSession = (s: State) => s.sessions.find(x => x.end === null) ?? null
export const exById = (s: State, id: string) => s.exercises.find(e => e.id === id)
export const seanceById = (s: State, id: string | null | undefined) => (id ? s.seances.find(x => x.id === id) : undefined)
export const sortedSeances = (s: State) => [...s.seances].sort((a, b) => a.order - b.order)
export const setsOf = (s: State, sessionId: string) => s.sets.filter(x => x.sessionId === sessionId).sort((a, b) => a.ts - b.ts)

// ---------- Séances réalisées ----------
export function startSession(seanceId: string | null) {
  const cur = activeSession(state)
  if (cur) return cur
  const sess: Session = { id: uid(), seanceId, start: Date.now(), end: null }
  commit('sessions', [...state.sessions, sess])
  return sess
}

export function finishSession(): string | null {
  const cur = activeSession(state)
  if (!cur) return null
  stopRest()
  const has = state.sets.some(x => x.sessionId === cur.id)
  if (!has) { commit('sessions', state.sessions.filter(x => x.id !== cur.id)); return null }
  commit('sessions', state.sessions.map(x => (x.id === cur.id ? { ...x, end: Date.now() } : x)))
  return cur.id
}

/** Clôture automatique d'une séance oubliée (2 h sans saisie). */
export function autoCloseCheck() {
  const cur = activeSession(state)
  if (!cur || !state.settings.autoClose) return
  const sets = setsOf(state, cur.id)
  const last = sets.length ? sets[sets.length - 1].ts : cur.start
  if (Date.now() - last < 2 * 3600 * 1000) return
  if (!sets.length) { commit('sessions', state.sessions.filter(x => x.id !== cur.id)); return }
  stopRest()
  commit('sessions', state.sessions.map(x => (x.id === cur.id ? { ...x, end: last } : x)))
}

// ---------- Séries ----------
export function addSet(exerciseId: string, kg: number, reps: number) {
  const sess = activeSession(state) ?? startSession(null)
  const set: SetEntry = { id: uid(), sessionId: sess.id, exerciseId, kg, reps, ts: Date.now() }
  commit('sets', [...state.sets, set])
  const ex = exById(state, exerciseId)
  const rest = ex?.rest ?? state.settings.defaultRest
  const r: RestState = { exerciseId, setId: set.id, startedAt: set.ts, endsAt: set.ts + rest * 1000 }
  setState({ rest: r, restDone: null })
  saveLocal('rest', r)
  if (state.settings.beep && !isFixture()) armAlarm(r.endsAt)
  return set
}
export function updateSet(id: string, kg: number, reps: number) {
  commit('sets', state.sets.map(x => (x.id === id ? { ...x, kg, reps } : x)))
}
/** Annule un exercice : efface les séries données (celles du jour). */
export function deleteSets(ids: string[]) {
  const set = new Set(ids)
  commit('sets', state.sets.filter(x => !set.has(x.id)))
  if (state.rest && set.has(state.rest.setId)) stopRest()
}
export function deleteSet(id: string) {
  commit('sets', state.sets.filter(x => x.id !== id))
  if (state.rest?.setId === id) stopRest()
}

// ---------- Repos ----------
export function addRest(sec: number) {
  if (!state.rest) return
  const r = { ...state.rest, endsAt: state.rest.endsAt + sec * 1000 }
  setState({ rest: r }); saveLocal('rest', r)
  if (state.settings.beep && !isFixture()) armAlarm(r.endsAt)
}
export function stopRest() { disarmAlarm(); setState({ rest: null }); saveLocal('rest', null) }
export function restFinished(mode: 'flash' | 'static', sound = true) {
  const r = state.rest
  if (!r) return
  if (!sound) disarmAlarm()
  setState({ rest: null, restDone: { mode, exerciseId: r.exerciseId, sound } })
  saveLocal('rest', null)
}
export function ackRestDone() {
  const d = state.restDone
  setState({ restDone: null })
  if (d) navigate({ name: 'exercise', id: d.exerciseId })
}

// ---------- Exercices ----------
export function updateExercise(id: string, patch: Partial<Exercise>) {
  commit('exercises', state.exercises.map(e => (e.id === id ? { ...e, ...patch } : e)))
}
export function createExercise(p: Pick<Exercise, 'name' | 'muscle' | 'rest'>): Exercise {
  const ex: Exercise = { id: uid(), equipment: '', technique: '', alternatives: [], lumbar: '', status: 'Confirmé', officialPhoto: '', myPhoto: '', settingsNote: '', archived: false, ...p }
  commit('exercises', [...state.exercises, ex])
  return ex
}
export function deleteExercise(id: string) {
  const used = state.sets.some(x => x.exerciseId === id)
  if (used) commit('exercises', state.exercises.map(e => (e.id === id ? { ...e, archived: true } : e)))
  else commit('exercises', state.exercises.filter(e => e.id !== id))
  if (state.seances.some(s => s.items.some(i => i.exerciseId === id)))
    commit('seances', state.seances.map(s => ({ ...s, items: s.items.filter(i => i.exerciseId !== id) })))
}
export async function setMyPhoto(id: string, blob: Blob) {
  const path = `photos/${id}-${Date.now()}.jpg`
  if (!isFixture()) await photoSet(path, blob)
  updateExercise(id, { myPhoto: path })
  if (!isFixture()) sync.enqueue(path)
}

// ---------- Séances fixes ----------
export function updateSeance(id: string, patch: Partial<Seance>) {
  commit('seances', state.seances.map(s => (s.id === id ? { ...s, ...patch } : s)))
}
export function updateItem(seanceId: string, index: number, patch: Partial<SeanceItem>) {
  const s = seanceById(state, seanceId)
  if (!s) return
  updateSeance(seanceId, { items: s.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })
}
export function removeItem(seanceId: string, index: number) {
  const s = seanceById(state, seanceId)
  if (s) updateSeance(seanceId, { items: s.items.filter((_, i) => i !== index) })
}
export function addItem(seanceId: string, exerciseId: string) {
  const s = seanceById(state, seanceId)
  if (s) updateSeance(seanceId, { items: [...s.items, { exerciseId, sets: 3, repsMin: 8, repsMax: 12, rir: '1-2', note: '' }] })
}
const nextSeanceName = () => {
  const nums = state.seances.map(s => Number(/(\d+)$/.exec(s.name)?.[1] ?? 0))
  return `Séance ${Math.max(0, ...nums) + 1}`
}
export function createSeance(): Seance {
  const s: Seance = { id: uid(), name: nextSeanceName(), title: 'Nouvelle séance', order: Math.max(-1, ...state.seances.map(x => x.order)) + 1, items: [] }
  commit('seances', [...state.seances, s])
  return s
}
export function duplicateSeance(id: string) {
  const src = seanceById(state, id)
  if (!src) return
  const s: Seance = { ...src, id: uid(), name: nextSeanceName(), order: Math.max(...state.seances.map(x => x.order)) + 1, items: src.items.map(i => ({ ...i })) }
  commit('seances', [...state.seances, s])
}
export function deleteSeance(id: string) { commit('seances', state.seances.filter(s => s.id !== id)) }
export function reorderSeances(ids: string[]) {
  commit('seances', state.seances.map(s => ({ ...s, order: ids.indexOf(s.id) })))
}

// ---------- Réglages ----------
export function updateSettings(patch: Partial<Settings>) {
  const s = { ...state.settings, ...patch }
  setState({ settings: s })
  saveLocal('settings', s)
  if ('token' in patch || 'repo' in patch) void sync.pullAndMerge()
}
