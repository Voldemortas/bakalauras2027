import {useState, type ReactNode} from 'react'
import {useDismiss} from './useDismiss.ts'

export function Popup({
  className,
  toggleClassName,
  toggle,
  label,
  children,
}: {
  className: string
  toggleClassName: string
  toggle: ReactNode
  label?: string
  children: ReactNode
}) {
  const [isOpen, setOpen] = useState(false)
  const {rootRef, toggleRef, onBlur} = useDismiss(isOpen, setOpen)

  return (
    <div className={className} ref={rootRef} onBlur={onBlur}>
      <button
        className={`button ${toggleClassName}`}
        ref={toggleRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        {toggle}
      </button>
      {isOpen ? children : null}
    </div>
  )
}
