import type { Toast as ToastState } from './useToast'

interface Props {
  toast: ToastState | null
  onClose: (id: number) => void
  onHold: () => void
  onRelease: (id: number) => void
}

/** The toast under the top bar; its action closes it once taken. */
export function Toast({ toast, onClose, onHold, onRelease }: Props) {
  const action = toast?.action
  return (
    <div
      className={`toast${toast ? ' show' : ''}${action ? ' has-action' : ''}`}
      role="status"
      aria-live="polite"
      onMouseEnter={action ? onHold : undefined}
      onMouseLeave={action && toast ? () => onRelease(toast.id) : undefined}
      onFocus={action ? onHold : undefined}
      onBlur={action && toast ? () => onRelease(toast.id) : undefined}
    >
      {toast?.text}
      {toast && action && (
        <button
          className="toast-action"
          onClick={() => {
            action.run()
            onClose(toast.id)
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
