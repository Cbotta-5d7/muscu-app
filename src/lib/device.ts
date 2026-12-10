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

// ---- Alarme de fin de repos jouée comme un média ----
// Un fichier audio « silence de la durée du repos + bip de 2 s » continue de jouer
// quand une autre appli est au premier plan ou que l'écran est verrouillé.
let alarm: HTMLAudioElement | null = null
let alarmUrl = ''
let alarmEnd = 0
function alarmWav(silenceSec: number): Blob {
  const rate = 8000, beepSec = 2
  const n = Math.round((silenceSec + beepSec) * rate)
  const buf = new ArrayBuffer(44 + n)
  const v = new DataView(buf)
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true)
  w(36, 'data'); v.setUint32(40, n, true)
  const start = Math.round(silenceSec * rate)
  for (let i = 0; i < n; i++) {
    let s = 128
    if (i >= start) {
      const t = (i - start) / rate
      const on = (t % 0.5) < 0.42 // quatre impulsions sur 2 s
      if (on) s = 128 + (Math.sin(2 * Math.PI * 880 * t) > 0 ? 70 : -70)
    }
    v.setUint8(44 + i, s)
  }
  return new Blob([buf], { type: 'audio/wav' })
}
/** À appeler lors d'un geste (validation, +30 s). */
export function armAlarm(endsAt: number) {
  disarmAlarm()
  try {
    alarm ??= new Audio()
    alarmUrl = URL.createObjectURL(alarmWav(Math.max(0, (endsAt - Date.now()) / 1000)))
    alarm.src = alarmUrl
    alarmEnd = endsAt
    void alarm.play().catch(() => { alarmEnd = 0 })
  } catch { alarmEnd = 0 }
}
export function disarmAlarm() {
  alarmEnd = 0
  if (alarm) { alarm.pause(); alarm.removeAttribute('src'); alarm.load() }
  if (alarmUrl) { URL.revokeObjectURL(alarmUrl); alarmUrl = '' }
}
/** Vrai si l'alarme média est en cours : elle joue elle-même le bip. */
export const alarmArmed = () => alarmEnd > 0 && !!alarm && !alarm.paused
