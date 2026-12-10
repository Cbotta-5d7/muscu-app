import { openDB, type IDBPDatabase } from 'idb'

let dbp: Promise<IDBPDatabase> | null = null
const db = () => (dbp ??= openDB('muscu', 1, {
  upgrade(d) { d.createObjectStore('kv'); d.createObjectStore('photos') },
}))

export const kvGet = async <T>(k: string): Promise<T | undefined> => (await db()).get('kv', k)
export const kvSet = async (k: string, v: unknown) => { await (await db()).put('kv', v, k) }
export const photoGet = async (k: string): Promise<Blob | undefined> => (await db()).get('photos', k)
export const photoSet = async (k: string, v: Blob) => { await (await db()).put('photos', v, k) }
