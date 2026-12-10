import type { CSSProperties, ReactNode } from 'react'

/** Carte dont tout le fond se remplit de gauche à droite (animé). */
export function FillCard({ pct, fill, style, children, onClick, as = 'div', testId }: { pct: number; fill: string; style: CSSProperties; children: ReactNode; onClick?: () => void; as?: 'div' | 'button'; testId?: string }) {
  const Tag = as
  return (
    <Tag data-testid={testId} onClick={onClick} style={{ position: 'relative', overflow: 'hidden', ...(as === 'button' ? { font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer' } : {}), ...style }}>
      <span aria-hidden="true" className="fill" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.max(0, Math.min(100, pct))}%`, background: fill }} />
      {children}
    </Tag>
  )
}
