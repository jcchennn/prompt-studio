import { useEffect, useRef, type ReactNode } from 'react'

/** Changes closer together than this, like keystrokes, make one run: the fade plays once, at its start. */
const RUN_MS = 500

/**
 * The editor plate's frame. When what the plate draws changes (`drawing`), the plate replays its short redraw
 * fade (DESIGN.md) without being built again, so typing does not keep it dimmed.
 */
export function PlateFrame({ drawing, children }: { drawing: string; children: ReactNode }) {
  const frame = useRef<HTMLSpanElement>(null)
  const last = useRef({ drawing, at: -Infinity })
  useEffect(() => {
    const before = last.current
    if (before.drawing === drawing) return
    const at = performance.now()
    last.current = { drawing, at }
    // The fade is a CSS animation on the plate (styles.css): switching it to its twin keyframes starts it over.
    const el = frame.current
    if (el && at - before.at > RUN_MS) el.dataset.redraw = el.dataset.redraw === 'again' ? 'over' : 'again'
  }, [drawing])
  return (
    <span ref={frame} className="frame">
      {children}
    </span>
  )
}
