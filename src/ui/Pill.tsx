import type { CSSProperties, ReactNode } from 'react'
export function Pill({ children, style, onClick }: { children: ReactNode; style?: CSSProperties; onClick?: () => void }) {
  return <span onClick={onClick} style={{ padding: '5px 10px', borderRadius: 14, fontSize: 13, fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', ...style }}>{children}</span>
}
/** Pastille « Lombaires » (ajout section G). */
export function LumbarPill({ onClick, small }: { onClick?: (e: React.MouseEvent) => void; small?: boolean }) {
  return <span className={onClick ? 'hit' : undefined} role={onClick ? 'button' : undefined} data-testid="lumbar-pill" onClick={onClick} style={{ padding: small ? '2px 8px' : '3px 9px', borderRadius: 14, background: '#FDE8EA', color: '#C2364A', fontSize: small ? 11 : 12, fontWeight: 700, whiteSpace: 'nowrap', flex: 'none', cursor: onClick ? 'pointer' : undefined }}>Lombaires</span>
}
