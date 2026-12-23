import { useCallback, useEffect, useRef, useState } from 'react'

/** A toast's one button, like 復原. */
export interface ToastAction {
  label: string
  run: () => void
}

export interface Toast {
  id: number
  text: string
  action?: ToastAction
}

const PLAIN_MS = 2200
/** Long enough to read the line and reach its button. */
const ACTION_MS = 6000

/** One toast at a time, at the top. One with an action stays longer and waits while pointed at or focused. */
export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const count = useRef(0)
  /** The id of the toast showing, 0 for none. */
  const showing = useRef(0)

  /** Takes the toast down: the given one only, if it is still showing, or whichever is. */
  const close = useCallback((id?: number) => {
    if (!showing.current || (id !== undefined && id !== showing.current)) return
    window.clearTimeout(timer.current)
    showing.current = 0
    setToast(null)
  }, [])
  const closeLater = useCallback(
    (id: number, ms: number) => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => close(id), ms)
    },
    [close],
  )

  /** Shows a toast and returns its id, so its owner can take it down without touching a newer one. */
  const show = useCallback(
    (text: string, action?: ToastAction) => {
      const id = ++count.current
      showing.current = id
      setToast({ id, text, action })
      closeLater(id, action ? ACTION_MS : PLAIN_MS)
      return id
    },
    [closeLater],
  )
  const hold = useCallback(() => window.clearTimeout(timer.current), [])
  const release = useCallback((id: number) => closeLater(id, PLAIN_MS), [closeLater])

  useEffect(() => () => window.clearTimeout(timer.current), [])
  return { toast, show, close, hold, release }
}
