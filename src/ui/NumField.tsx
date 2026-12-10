import { C } from './tokens'

/** Grand champ numérique (Kg / Répétitions). Virgule acceptée. */
export function NumField({ label, value, onChange, decimal, testId }: { label: string; value: string; onChange: (v: string) => void; decimal?: boolean; testId?: string }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: C.sub }}>{label}
      <input data-testid={testId} value={value} inputMode={decimal ? 'decimal' : 'numeric'} enterKeyHint="done"
        onChange={e => onChange(decimal ? e.target.value.replace(/[^0-9.,]/g, '').replace('.', ',') : e.target.value.replace(/\D/g, ''))}
        onFocus={e => e.target.select()}
        onKeyDown={e => { if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); e.currentTarget.blur() } }}
        style={{ height: 64, borderRadius: 22, border: '2px solid #E6DDD5', background: '#F7F4F1', color: '#1D1A26', fontSize: 32, fontWeight: 800, textAlign: 'center', boxSizing: 'border-box', width: '100%', fontVariantNumeric: 'tabular-nums', letterSpacing: 0 }} />
    </label>
  )
}
