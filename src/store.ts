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

const DEFAULT_SETTINGS: Settings = { defaultRest: 150, beep: true, autoClose: true, token: '', repo: 'Cbotta-5d7/muscu-app' }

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
  // Les données vont maintenant dans le dossier data/ du dépôt de l'appli.
  if (patch.settings.repo === 'Cbotta-5d7/muscu-data') patch.settings = { ...patch.settings, repo: DEFAULT_SETTINGS.repo }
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
  if (files[0] && !(await kvGet('techV1'))) {
    const T: Record<string, [string, string]> = {"Lying Chest Press": ["Allongé, omoplates serrées, pieds au sol. Poignées à mi-poitrine, descends en contrôle jusqu'à l'étirement sans décoller les fessiers.", "Règle le banc pour que les poignées soient à hauteur du milieu de la poitrine (ligne des tétons). Allongé, tête, omoplates et fessiers en contact avec le banc, pieds à plat au sol. Prise un peu plus large que les épaules, paumes vers les pieds, poignets droits dans l'axe des avant-bras. Coudes à environ 45-60° du buste (pas à 90°), juste sous la ligne des épaules. Descends en 2 s jusqu'à l'étirement de la poitrine, pousse sans verrouiller les coudes."], "Incline Dumbbell Press": ["Pieds au sol, fessiers et omoplates sur le banc.", "Banc incliné à 30° (deux crans au-dessus du plat, pas plus de 45°). Tête, omoplates et fessiers contre le banc, pieds à plat. Haltères au-dessus du haut de la poitrine, paumes vers les pieds. Descends en 2 s jusqu'à ce que les haltères arrivent au niveau des épaules, coudes à environ 45-60° du buste et sous les poignets. Remonte en rapprochant légèrement les haltères, sans les entrechoquer."], "Shoulder Press": ["Assis, dos entièrement collé au dossier. Si tu cambres pour finir la répétition, la série est terminée.", "Règle le siège pour que les poignées soient à hauteur des épaules (ou juste au-dessus) au départ. Dos, tête et bas du dos collés au dossier, pieds à plat. Prise neutre (paumes face à face) si tes épaules sont sensibles, sinon paumes vers l'avant. Coudes légèrement devant le buste, sous les poignets. Pousse vers le haut sans verrouiller, redescends en 2 s jusqu'à hauteur des épaules. Si tu cambres pour finir, la série est terminée."], "Pec Fly": ["Dos au dossier, coudes légèrement fléchis. Cherche l'étirement en position ouverte sans cambrer.", "Règle le siège pour que les poignées soient à hauteur des épaules et tes bras parallèles au sol. Dos et tête collés au dossier, pieds à plat. Coudes légèrement fléchis et fixes du début à la fin : seules les épaules bougent. Rapproche les poignées devant la poitrine en 1 s, reviens en 2 s jusqu'à sentir l'étirement des pectoraux, sans que les coudes passent derrière la ligne des épaules."], "Dumbbell Lateral Raise": ["Assis dos soutenu. Monte jusqu'à l'horizontale, coudes légèrement fléchis. Sur la dernière série, demi-répétitions basses possibles jusqu'à l'échec.", "Assis sur un banc, dossier vertical, dos collé. Haltères le long du corps, paumes vers le corps, coudes légèrement fléchis. Monte les bras sur les côtés en menant avec les coudes, jusqu'à hauteur des épaules, pas plus haut. Les coudes restent au niveau des poignets ou légèrement au-dessus. Pas d'élan, pas de haussement d'épaules. Redescends en 2-3 s."], "Dumbbell Lying Triceps Extension": ["Allongé, coudes orientés légèrement vers l'arrière, descends les haltères près de la tête.", "Allongé sur un banc plat, pieds au sol. Haltères bras tendus au-dessus des épaules, paumes face à face (prise neutre). Bras légèrement inclinés vers la tête. Garde les bras fixes et les coudes serrés, pointés vers le plafond : seuls les avant-bras bougent. Descends en 2-3 s jusqu'à ce que les haltères arrivent à côté des tempes, puis tends les bras sans verrouiller."], "Leg Extension": ["Dos au dossier, mains sur les poignées. Contrôle la descente.", "Règle le dossier pour que l'arrière des genoux touche le bord du siège et que l'axe de rotation de la machine soit en face de tes genoux. Le boudin repose sur le bas des tibias, juste au-dessus des chevilles. Tiens les poignées, fessiers collés au siège. Tends les jambes en 1 s sans à-coup, marque un temps en haut, redescends en 2-3 s jusqu'à environ 90°."], "Leg Press": ["Bas du dos plaqué. Descends seulement tant que le bassin ne décolle pas du siège. Pas de verrouillage des genoux.", "Dos et fessiers collés au dossier, poignées en main. Pieds à plat au milieu de la plateforme, écartés largeur d'épaules, pointes légèrement ouvertes. Genoux dans l'axe des pieds, sans rentrer vers l'intérieur. Descends en 2 s jusqu'à environ 90° aux genoux, et stop avant que le bassin décolle ou que le bas du dos s'arrondisse. Pousse avec tout le pied, sans verrouiller les genoux en haut."], "Lat Pulldown": ["Cuisses bloquées sous les boudins, très légère inclinaison du buste. Pas d'élan, tire avec les coudes.", "Règle le boudin pour bloquer les cuisses, pieds à plat. Prise un peu plus large que les épaules, paumes vers l'avant, pouces au-dessus de la barre si tu sens trop les biceps. Buste légèrement incliné en arrière (10-20°), poitrine sortie. Commence en abaissant les épaules, puis tire les coudes vers le bas et vers les hanches jusqu'à ce que la barre touche le haut de la poitrine. Jamais derrière la nuque. Remonte en 2 s jusqu'à bras tendus."], "Seated Row": ["Poitrine contre l'appui pectoral. Tire vers le nombril, sans arrondir ni cambrer.", "Règle le siège pour que les poignées soient à hauteur du bas de la poitrine, et le coussin pour que ta poitrine y repose bras tendus. Poignées verticales, paumes face à face, poignets droits. Poitrine collée au coussin du début à la fin. Tire les coudes vers l'arrière le long du corps, jusqu'à ce qu'ils dépassent légèrement le buste, en serrant les omoplates. Tire avec les coudes, pas avec les mains. Reviens en 2 s jusqu'à bras tendus et omoplates écartées."], "Rear Delt Fly": ["Poitrine contre le dossier, bras presque tendus. Ouvre sans hausser les épaules.", "Assis face à la machine, poitrine contre le dossier. Règle le siège pour que les poignées soient à hauteur des épaules. Prise neutre (paumes face à face) ou paumes vers le bas, coudes légèrement fléchis et fixes. Ouvre les bras vers l'arrière en arc de cercle jusqu'à ce que les mains soient dans l'alignement des épaules, pas au-delà. Ne serre pas trop les omoplates et ne hausse pas les épaules. Buste immobile, reviens en 2 s."], "Seated Dumbbell Curl": ["Dos au dossier, coudes fixes, sans balancer.", "Assis sur un banc, dossier vertical, dos et tête collés. Haltères bras tendus le long du corps, paumes vers l'avant. Coudes collés aux flancs et fixes : ils ne doivent pas avancer. Monte jusqu'à ce que les avant-bras soient presque verticaux, serre les biceps, redescends en 2-3 s jusqu'à bras tendus. Aucun balancement."], "Incline Dumbbell Curl": ["Dos entièrement sur le banc, biceps en étirement en bas.", "Dossier du banc à environ 60° par rapport au sol (incliné de 30° en arrière). Dos et tête collés au dossier, bras pendants à la verticale, légèrement derrière le buste. Paumes vers l'avant. Coudes immobiles et pointés vers le sol. Monte sans avancer les coudes, redescends en 2-3 s jusqu'à bras complètement tendus pour garder l'étirement. Charge plus légère qu'au curl assis."], "Seated Leg Curl": ["Bassin calé contre le dossier, boudin sur les cuisses.", "Règle le dossier pour que l'axe de rotation de la machine soit en face de tes genoux. Le boudin inférieur se place sous les mollets, juste au-dessus des talons. Le boudin supérieur bloque les cuisses juste au-dessus des genoux, bien serré. Buste légèrement penché en avant, poignées en main. Fléchis les jambes en 1 s le plus loin possible, redescends en 2-3 s jusqu'à jambes presque tendues."], "Seated Dumbbell Hammer Curl": ["Prise neutre, coudes fixes.", "Assis sur un banc, dossier vertical, dos collé. Haltères le long du corps, paumes face à face (prise marteau), qu'elles gardent toute la série. Coudes collés aux flancs et fixes. Monte jusqu'à ce que les avant-bras soient presque verticaux, redescends en 2-3 s jusqu'à bras tendus. Travaille surtout le brachial et l'avant-bras."], "Triceps Press": ["Dos au dossier, coudes près du corps, pousse vers le bas sans hausser les épaules.", "Règle le siège pour que les poignées soient à hauteur du bas de la poitrine, coudes fléchis à environ 90° au départ. Dos collé au dossier, ceinture ou cuisses bloquées si la machine le permet. Prise neutre ou paumes vers le bas, poignets droits. Coudes serrés le long du corps et fixes : pousse vers le bas uniquement en tendant les avant-bras, sans hausser les épaules ni pencher le buste. Remonte en 2 s."]}
    if (state.exercises.some(e => T[e.name] && e.technique === T[e.name][0])) migCommit('exercises', state.exercises.map(e => (T[e.name] && e.technique === T[e.name][0] ? { ...e, technique: T[e.name][1] } : e)))
    await kvSet('techV1', true)
  }
  // Une seule fois : ajoute le mollet assis au catalogue (sans toucher aux séances).
  if (files[0] && !(await kvGet('exV2'))) {
    const add = seedExercises().filter(e => e.id === 'seated-calf-raise' && !state.exercises.some(x => x.id === e.id))
    if (add.length) migCommit('exercises', [...state.exercises, ...add])
    await kvSet('exV2', true)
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
  // Repos en cours et ouverture d'un autre exercice : le repos suit ce nouvel exercice,
  // pour que la fin du repos ne ramène pas à l'exercice précédent.
  if (route.name === 'exercise' && state.rest && state.rest.exerciseId !== route.id) {
    const r = { ...state.rest, exerciseId: route.id }
    setState({ rest: r }); saveLocal('rest', r)
  }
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

/** Ajoute un exercice à la séance en cours seulement (le programme n'est pas modifié). */
export function addToSession(exerciseId: string) {
  const cur = activeSession(state)
  if (!cur) return
  const removed = (cur.removed ?? []).filter(id => id !== exerciseId)
  const base = cur.seanceId ? seanceById(state, cur.seanceId)?.items ?? [] : []
  const inPlan = base.some(i => i.exerciseId === exerciseId) || (cur.added ?? []).some(i => i.exerciseId === exerciseId)
  let added = cur.added ?? []
  if (!inPlan) {
    // Réglages repris d'une autre séance qui contient l'exercice, sinon 3 séries de 8 à 12.
    const tpl = state.seances.flatMap(x => x.items).find(i => i.exerciseId === exerciseId)
    added = [...added, tpl ? { ...tpl } : { exerciseId, sets: 3, repsMin: 8, repsMax: 12, rir: '1-2', note: '' }]
  }
  commit('sessions', state.sessions.map(x => (x.id === cur.id ? { ...x, added, removed } : x)))
}

/** Retire un exercice de la séance en cours seulement, avec ses séries du jour. */
export function removeFromSession(exerciseId: string) {
  const cur = activeSession(state)
  if (!cur) return
  const ids = state.sets.filter(x => x.sessionId === cur.id && x.exerciseId === exerciseId).map(x => x.id)
  if (ids.length) deleteSets(ids)
  if (state.rest?.exerciseId === exerciseId) stopRest()
  const added = (cur.added ?? []).filter(i => i.exerciseId !== exerciseId)
  const removed = [...new Set([...(cur.removed ?? []), exerciseId])]
  commit('sessions', state.sessions.map(x => (x.id === cur.id ? { ...x, added, removed } : x)))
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
