// Synchronisation en arrière-plan vers le dossier data/ du dépôt GitHub choisi (API Contents de GitHub).
// File d'attente persistée, anti-rebond de 2 s, relance automatique, dernière écriture gagnante.
import type { DataKey } from '../types'
import { applyRemote, getState, isFixture, setState } from '../store'
import { kvGet, kvSet, photoGet, photoSet } from './db'

const KEYS: DataKey[] = ['exercises', 'seances', 'sessions', 'sets']
interface Meta { pending: string[]; shas: Record<string, string>; lastSync: number | null }
let meta: Meta = { pending: [], shas: {}, lastSync: null }
let timer: ReturnType<typeof setTimeout> | null = null
let running = false
let backoff = 0

const api = (path: string) => {
  const { repo } = getState().settings
  return `https://api.github.com/repos/${repo.trim()}/contents/data/${path}`
}
const headers = (extra: Record<string, string> = {}) => ({
  Authorization: `Bearer ${getState().settings.token.trim()}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
  ...extra,
})
const configured = () => { const s = getState().settings; return !!s.token.trim() && /^[^/\s]+\/[^/\s]+$/.test(s.repo.trim()) }

function publish(status?: 'ok' | 'error', error?: string) {
  const pending = meta.pending.length
  setState({
    sync: {
      status: !configured() ? 'off' : status === 'error' ? 'error' : pending ? 'pending' : 'ok',
      pending, lastSync: meta.lastSync, error,
    },
  })
}
const saveMeta = () => kvSet('syncMeta', meta)

// ---- encodage ----
async function blobToB64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let s = ''
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(s)
}
const textToB64 = (t: string) => blobToB64(new Blob([t]))
const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64.replace(/\n/g, '')), c => c.charCodeAt(0))

async function getSha(path: string): Promise<string | undefined> {
  const r = await fetch(api(path), { headers: headers(), cache: 'no-store' })
  if (r.status === 404) return undefined
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  return (await r.json()).sha
}

async function put(path: string, content: string, retry = true): Promise<void> {
  const body = { message: `muscu: ${path}`, content, sha: meta.shas[path] }
  const r = await fetch(api(path), { method: 'PUT', headers: headers({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) })
  if (r.ok) { meta.shas[path] = (await r.json()).content.sha; return }
  if ((r.status === 409 || r.status === 422) && retry) {
    // sha périmé ou manquant : on récupère le sha actuel et on écrase (dernière écriture gagnante).
    const sha = await getSha(path)
    if (sha) meta.shas[path] = sha; else delete meta.shas[path]
    return put(path, content, false)
  }
  if (r.status === 401) throw new Error('Jeton invalide ou expiré')
  if (r.status === 403) throw new Error("Jeton sans droit d'écriture sur ce dépôt")
  if (r.status === 404) throw new Error('Dépôt introuvable')
  throw new Error(`GitHub ${r.status}`)
}

async function uploadOne(path: string) {
  if (path.endsWith('.json')) {
    const key = path.replace('.json', '') as DataKey
    const s = getState()
    await put(path, await textToB64(JSON.stringify({ updatedAt: s.updatedAt[key], items: s[key] }, null, 1)))
  } else {
    const blob = await photoGet(path)
    if (!blob) return
    await put(path, await blobToB64(blob))
  }
}

async function flush() {
  timer = null
  if (running || isFixture()) return
  if (!configured()) { publish(); return }
  if (!navigator.onLine) { publish(); return }
  running = true
  try {
    while (meta.pending.length) {
      const path = meta.pending[0]
      await uploadOne(path)
      meta.pending = meta.pending.filter(p => p !== path)
      meta.lastSync = Date.now()
      await saveMeta()
    }
    backoff = 0
    publish('ok')
  } catch (e) {
    // Absence de réseau : simple attente (point orange), pas une erreur.
    if (e instanceof TypeError) publish(); else publish('error', (e as Error).message)
    backoff = Math.min(backoff ? backoff * 2 : 5000, 120000)
    timer = setTimeout(flush, backoff)
  } finally {
    running = false
  }
  if (meta.pending.length && !timer) schedule()
}

function schedule(delay = 2000) {
  if (timer) clearTimeout(timer)
  timer = setTimeout(flush, delay)
}

async function readRemote(path: string): Promise<{ sha: string; text: string } | null> {
  const r = await fetch(api(path), { headers: headers(), cache: 'no-store' })
  if (r.status === 404) return null
  if (r.status === 401) throw new Error('Jeton invalide ou expiré')
  if (r.status === 403) throw new Error("Jeton sans droit d'écriture sur ce dépôt")
  if (!r.ok) throw new Error(`GitHub ${r.status}`)
  const j = await r.json()
  let b64: string = j.content
  if (!b64 && j.git_url) {
    // Fichier > 1 Mo : lecture par l'API des blobs.
    const b = await fetch(j.git_url, { headers: headers() })
    b64 = (await b.json()).content
  }
  return { sha: j.sha, text: new TextDecoder().decode(b64ToBytes(b64)) }
}

export const sync = {
  async init() {
    meta = { ...meta, ...(await kvGet<Meta>('syncMeta')) }
    window.addEventListener('online', () => schedule(500))
    publish()
    if (configured()) await sync.pullAndMerge()
    if (meta.pending.length) schedule(500)
  },
  enqueue(path: string) {
    if (isFixture()) return
    if (!meta.pending.includes(path)) meta.pending.push(path)
    void saveMeta()
    publish()
    schedule()
  },
  /** Premier lancement ou nouveau jeton : récupère les données du dépôt, la plus récente l'emporte. */
  async pullAndMerge() {
    if (isFixture()) return
    if (!configured()) { publish(); return }
    try {
      for (const k of KEYS) {
        const path = `${k}.json`
        const remote = await readRemote(path)
        if (!remote) { if (!meta.pending.includes(path)) meta.pending.push(path); continue }
        meta.shas[path] = remote.sha
        const file = JSON.parse(remote.text) as { updatedAt: number; items: unknown[] }
        const local = getState().updatedAt[k]
        if (file.updatedAt > local) {
          await applyRemote(k, file)
          meta.pending = meta.pending.filter(p => p !== path)
        } else if (file.updatedAt < local && !meta.pending.includes(path)) meta.pending.push(path)
      }
      meta.lastSync = Date.now()
      await saveMeta()
      publish('ok')
      if (meta.pending.length) schedule(500)
    } catch (e) {
      publish('error', (e as Error).message)
      schedule(10000)
    }
  },
  /** Photo personnelle absente du téléphone (nouveau téléphone) : téléchargée depuis le dépôt. */
  async fetchPhoto(path: string): Promise<Blob | undefined> {
    const local = await photoGet(path)
    if (local || !configured() || isFixture()) return local
    try {
      const r = await fetch(api(path), { headers: headers({ Accept: 'application/vnd.github.raw+json' }) })
      if (!r.ok) return undefined
      const blob = new Blob([await r.arrayBuffer()], { type: 'image/jpeg' })
      await photoSet(path, blob)
      return blob
    } catch { return undefined }
  },
}
