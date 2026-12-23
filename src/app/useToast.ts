import { createContext, use, useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** A toast's one button, like 復原. */
export interface ToastAction {
  label: string
  run: () => void
}

export interface ToastOptions {
  action?: ToastAction
  /** Moves the focus to the action, for a change made from the keyboard; it goes back when the toast is done. */
  focus?: boolean
}

export interface Toast extends ToastOptions {
  id: number
  text: string
}

/** What a component needs to show a toast and to take its own down. */
export interface Toaster {
  /** Shows a toast in place of any other and returns its id. */
  show: (text: string, options?: ToastOptions) => number
  /** Takes the toast with this id down, if it is still showing; with no id, whichever is. */
  close: (id?: number) => void
}

export const ToastContext = createContext<Toaster | null>(null)

/** The app's toaster, for any component under `ToastContext`. */
export function useToaster(): Toaster {
  const toaster = use(ToastContext)
  if (!toaster) throw new Error('useToaster needs a ToastContext above it')
  return toaster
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
  const show = useCallback(
    (text: string, options: ToastOptions = {}) => {
      const id = ++count.current
      showing.current = id
      setToast({ id, text, ...options })
      closeLater(id, options.action ? ACTION_MS : PLAIN_MS)
      return id
    },
    [closeLater],
  )
  const hold = useCallback(() => window.clearTimeout(timer.current), [])
  const release = useCallback((id: number) => closeLater(id, PLAIN_MS), [closeLater])

  useEffect(() => () => window.clearTimeout(timer.current), [])
  const toaster = useMemo<Toaster>(() => ({ show, close }), [show, close])
  return { toast, toaster, hold, release }
}
