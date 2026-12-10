// Bip (Web Audio), vibration, maintien de l'écran allumé, redimensionnement des photos.
let ctx: AudioContext | null = null
/** À appeler lors d'un geste (validation d'une série) pour autoriser le son plus tard. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* pas de son */ }
}
/** Cloche douce de fin de repos, jouée comme un son court (moins de 5 s) :
 *  Android baisse la musique (Spotify) un instant au lieu de la couper. */
export function beep(_seconds = 2) {
  try {
    bell ??= new Audio(bellUrl())
    bell.currentTime = 0
    void bell.play().catch(() => { /* pas de son */ })
  } catch { /* pas de son */ }
}
let bell: HTMLAudioElement | null = null
let bellSrc = ''
function bellUrl(): string {
  if (bellSrc) return bellSrc
  const rate = 22050, dur = 2.4, n = Math.round(dur * rate)
  const buf = new ArrayBuffer(44 + n * 2)
  const v = new DataView(buf)
  const w = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  w(36, 'data'); v.setUint32(40, n * 2, true)
  // Deux coups de cloche (mi puis do), attaque douce, décroissance lente.
  const strikes: [number, number][] = [[0, 659.25], [0.9, 523.25]]
  for (let i = 0; i < n; i++) {
    const t = i / rate
    let x = 0
    for (const [t0, f] of strikes) {
      const u = t - t0
      if (u < 0) continue
      const env = Math.min(1, u / 0.012) * Math.exp(-u * 2.2)
      x += env * (Math.sin(2 * Math.PI * f * u) + 0.35 * Math.sin(2 * Math.PI * f * 2.01 * u) * Math.exp(-u * 3) + 0.15 * Math.sin(2 * Math.PI * f * 3.02 * u) * Math.exp(-u * 5))
    }
    v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x * 0.22)) * 32767, true)
  }
  bellSrc = URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }))
  return bellSrc
}
export function vibrate() { try { navigator.vibrate?.([400, 150, 400, 150, 400]) } catch { /* rien */ } }

let lock: WakeLockSentinel | null = null
export async function keepAwake(on: boolean) {
  try {
    if (on && !lock && document.visibilityState === 'visible' && 'wakeLock' in navigator) {
      lock = await navigator.wakeLock.request('screen')
      lock.addEventListener('release', () => { lock = null })
    } else if (!on && lock) { await lock.release(); lock = null }
  } catch { lock = null }
}

export async function resizePhoto(file: Blob, max = 1280): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k)
  c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('jpeg'))), 'image/jpeg', 0.8))
}

// ---- Fin de repos ----
// Plus de long fichier audio pendant le repos : il prenait la main sur la musique et coupait Spotify.
// La cloche courte est jouée à la fin du repos, appli ouverte ou en arrière-plan.
export function armAlarm(_endsAt: number) { try { bell ??= new Audio(bellUrl()); bell.load() } catch { /* rien */ } }
export function disarmAlarm() { /* rien à arrêter */ }
export const alarmArmed = () => false
