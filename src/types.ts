export const MUSCLES = ['Pectoraux', 'Dos', 'Épaules', 'Biceps', 'Triceps', 'Quadriceps', 'Ischio-jambiers', 'Fessiers', 'Adducteurs', 'Mollets', 'Abdominaux'] as const
export type Muscle = (typeof MUSCLES)[number]

export interface Exercise {
  id: string
  name: string
  equipment: string
  muscle: Muscle
  rest: number
  technique: string
  alternatives: string[]
  lumbar: string
  status: 'Confirmé' | 'Probable'
  officialPhoto: string
  /** Lien vers une vidéo de démonstration (facultatif). */
  video?: string
  myPhoto: string
  settingsNote: string
  archived: boolean
}

export interface SeanceItem {
  exerciseId: string
  sets: number
  repsMin: number
  repsMax: number
  rir: string
  note: string
}

export interface Seance {
  id: string
  name: string
  title: string
  order: number
  items: SeanceItem[]
}

export interface Session {
  id: string
  seanceId: string | null
  start: number
  end: number | null
  /** Exercices ajoutés pour cette séance seulement (le programme n'est pas modifié). */
  added?: SeanceItem[]
  /** Exercices du programme retirés pour cette séance seulement. */
  removed?: string[]
}

export interface SetEntry {
  id: string
  sessionId: string
  exerciseId: string
  kg: number
  reps: number
  ts: number
}

export interface Settings {
  defaultRest: number
  beep: boolean
  autoClose: boolean
  token: string
  repo: string
}

export interface RestState {
  exerciseId: string
  setId: string
  startedAt: number
  endsAt: number
  /** 'running' | 'done' (fini, en attente d'acquittement) */
  silent?: boolean
}

export type DataKey = 'exercises' | 'seances' | 'sessions' | 'sets'
export interface DataFile<T> { updatedAt: number; items: T[] }
