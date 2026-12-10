export const fmtKg = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',')
export const parseNum = (s: string) => {
  const v = parseFloat(s.trim().replace(',', '.'))
  return Number.isFinite(v) ? v : NaN
}
export const mss = (sec: number) => {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
/** Parse "2:30", "150" ou "2" (minutes si < 10) en secondes. */
export const parseMss = (s: string) => {
  const t = s.trim()
  if (t.includes(':')) {
    const [m, x] = t.split(':')
    const v = Number(m) * 60 + Number(x || 0)
    return Number.isFinite(v) ? v : NaN
  }
  const v = Number(t.replace(',', '.'))
  if (!Number.isFinite(v)) return NaN
  return v < 10 ? Math.round(v * 60) : Math.round(v)
}
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const DAYS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.']
export const dayMonth = (ts: number) => { const d = new Date(ts); return `${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const dayLong = (ts: number) => `${DAYS[new Date(ts).getDay()]} ${dayMonth(ts)}`
export const minutes = (ms: number) => `${Math.max(0, Math.round(ms / 60000))} min`
export const epley = (kg: number, reps: number) => kg * (1 + reps / 30)
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
export const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()
export const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`
