// Bip (Web Audio), vibration, maintien de l'écran allumé, redimensionnement des photos.
let ctx: AudioContext | null = null
/** À appeler lors d'un geste (validation d'une série) pour autoriser le son plus tard. */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { /* pas de son */ }
}
export function beep(seconds = 2) {
  try {
    unlockAudio()
    if (!ctx) return
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, t)
    // Quatre impulsions sur 2 s.
    for (let i = 0; i < 4; i++) {
      const s = t + i * (seconds / 4)
      gain.gain.setValueAtTime(0.25, s)
      gain.gain.setValueAtTime(0.0001, s + seconds / 4 - 0.08)
    }
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + seconds)
  } catch { /* pas de son */ }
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
