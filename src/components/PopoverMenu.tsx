import { useEffect, useId, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'

/** The Popover API (Chrome 114, Safari 17, Firefox 125): it handles Escape, outside clicks, focus return and the expanded state. */
const native = typeof HTMLElement !== 'undefined' && 'popover' in HTMLElement.prototype

export interface PopoverHandle {
  /** Takes the panel down, as after a pick that settles the menu. */
  close: () => void
}

interface Props {
  label: string
  /** The button's class and icon; the panel's class. */
  buttonClass: string
  icon: ReactNode
  className: string
  children: ReactNode
  ref?: Ref<PopoverHandle>
}

/**
 * A top bar button that drops down a panel. Uses the native popover; a browser without it gets the same behavior here,
 * instead of a panel that never closes under a button that does nothing.
 */
export function PopoverMenu({ label, buttonClass, icon, className, children, ref }: Props) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  const close = () => {
    if (native) {
      panel.current?.hidePopover()
      return
    }
    setOpen(false)
    if (panel.current?.contains(document.activeElement)) button.current?.focus()
  }
  useImperativeHandle(ref, () => ({ close }))

  useEffect(() => {
    if (native || !open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (!panel.current?.contains(target) && !button.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  return (
    <>
      <button
        ref={button}
        className={buttonClass}
        aria-label={label}
        title={label}
        {...(native ? { popoverTarget: id } : { 'aria-expanded': open, onClick: () => setOpen(!open) })}
      >
        {icon}
      </button>
      <div ref={panel} id={id} className={className} role="dialog" aria-label={label} {...(native ? { popover: 'auto' as const } : { hidden: !open })}>
        {children}
      </div>
    </>
  )
}
