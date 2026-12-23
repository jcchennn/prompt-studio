import { useEffect, useRef } from 'react'
import type { Toast as ToastState } from './useToast'

interface Props {
  toast: ToastState | null
  onClose: (id: number) => void
  onHold: () => void
  onRelease: (id: number) => void
}

/**
 * The toast under the top bar; its action closes it once taken. A toast shown with `focus` takes the focus to its action,
 * waits there, and gives the focus back to where it was once the action is taken or Escape closes it.
 */
export function Toast({ toast, onClose, onHold, onRelease }: Props) {
  const action = toast?.action
  const button = useRef<HTMLButtonElement>(null)
  /** Where the focus was before a toast took it, by that toast's id. */
  const back = useRef<{ id: number; to: HTMLElement } | null>(null)

  useEffect(() => {
    if (!toast?.focus || !toast.action) return
    const to = document.activeElement
    back.current = to instanceof HTMLElement ? { id: toast.id, to } : null
    button.current?.focus()
  }, [toast])

  const done = (id: number) => {
    onClose(id)
    const to = back.current?.id === id ? back.current.to : null
    back.current = null
    if (to?.isConnected) to.focus()
  }

  return (
    <div
      className={`toast${toast ? ' show' : ''}${action ? ' has-action' : ''}`}
      role="status"
      aria-live="polite"
      onMouseEnter={action ? onHold : undefined}
      onMouseLeave={action && toast ? () => onRelease(toast.id) : undefined}
      onFocus={action ? onHold : undefined}
      onBlur={action && toast ? () => onRelease(toast.id) : undefined}
      onKeyDown={
        toast
          ? (e) => {
              if (e.key !== 'Escape') return
              e.stopPropagation()
              done(toast.id)
            }
          : undefined
      }
    >
      {toast?.text}
      {toast && action && (
        <button
          ref={button}
          className="toast-action"
          onClick={() => {
            action.run()
            done(toast.id)
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
