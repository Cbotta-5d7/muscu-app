/** Fond d'un bouton de séance rempli en bleu selon les séries faites cette semaine. */
export function weekBg(pct: number, base: string, blue: string): string {
  if (pct <= 0) return base
  const p = Math.round(pct * 100)
  return `linear-gradient(90deg, ${blue} ${p}%, ${base} ${p}%)`
}
