/** Fine barre bleue en bas d'un bouton de séance : séries faites cette semaine. */
export function WeekBar({ pct, testId }: { pct: number; testId?: string }) {
  if (pct <= 0) return null
  return <span aria-hidden="true" data-testid={testId} style={{ position: 'absolute', left: 0, bottom: 0, height: 5, width: `${Math.round(pct * 100)}%`, background: '#2F74F0', borderRadius: 3, pointerEvents: 'none' }} />
}
