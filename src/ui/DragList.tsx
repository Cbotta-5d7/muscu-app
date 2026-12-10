import { useRef, useState, type CSSProperties, type ReactNode } from 'react'

/** Liste réordonnable par glisser (poignée). Ne valide l'ordre qu'au lâcher. */
export function DragList<T>({ items, keyOf, render, onReorder, gap = 8, style }: {
  items: T[]; keyOf: (t: T, i: number) => string; gap?: number; style?: CSSProperties
  render: (t: T, i: number, handle: (e: React.PointerEvent) => void, dragging: boolean) => ReactNode
  onReorder: (from: number, to: number) => void
}) {
  const [drag, setDrag] = useState<{ from: number; to: number; dy: number } | null>(null)
  const refs = useRef<(HTMLDivElement | null)[]>([])
  const start = (i: number) => (e: React.PointerEvent) => {
    e.preventDefault()
    const el = refs.current[i]
    if (!el) return
    const step = el.offsetHeight + gap
    const y0 = e.clientY
    let cur = { from: i, to: i, dy: 0 }
    setDrag(cur)
    const move = (ev: PointerEvent) => {
      const dy = ev.clientY - y0
      const to = Math.max(0, Math.min(items.length - 1, i + Math.round(dy / step)))
      cur = { from: i, to, dy }
      setDrag(cur)
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      setDrag(null)
      if (cur.to !== cur.from) onReorder(cur.from, cur.to)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
  }
  const shift = (i: number) => {
    if (!drag || i === drag.from) return 0
    const step = (refs.current[drag.from]?.offsetHeight ?? 0) + gap
    if (drag.from < i && i <= drag.to) return -step
    if (drag.to <= i && i < drag.from) return step
    return 0
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>
      {items.map((t, i) => (
        <div key={keyOf(t, i)} ref={el => { refs.current[i] = el }} style={{ display: 'flex', flexDirection: 'column', flex: '0 1 auto', minHeight: 40, position: 'relative', zIndex: drag?.from === i ? 2 : 1, transform: `translateY(${drag?.from === i ? drag.dy : shift(i)}px)`, transition: drag?.from === i ? 'none' : 'transform 0.15s ease' }}>
          {render(t, i, start(i), drag?.from === i)}
        </div>
      ))}
    </div>
  )
}
export const move = <T,>(a: T[], from: number, to: number) => { const b = [...a]; const [x] = b.splice(from, 1); b.splice(to, 0, x); return b }
