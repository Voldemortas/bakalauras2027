import {useState, type ReactNode} from 'react'
import {Icon} from 'src/routes/common/Icon.tsx'
import {useDismiss} from 'src/routes/common/useDismiss.ts'

const CHEVRON = 'M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z'

export function FilterMenu({
  name,
  label,
  text,
  count,
  iconPath,
  isNamed,
  isDisabled,
  children,
}: {
  name: string
  label: string
  text: string
  count?: number
  iconPath?: string
  isNamed?: boolean
  isDisabled?: boolean
  children: (close: () => void) => ReactNode
}) {
  const [isOpen, setOpen] = useState(false)
  const {rootRef, toggleRef, onBlur} = useDismiss(isOpen, setOpen)

  const close = () => {
    setOpen(false)
    toggleRef.current!.focus()
  }

  return (
    <div
      className={`filter-menu filter-menu--${name}`}
      ref={rootRef}
      onBlur={onBlur}
    >
      <button
        className="button filter-menu__toggle"
        ref={toggleRef}
        type="button"
        title={text}
        aria-label={isNamed ? `${label}: ${text} (${count})` : undefined}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        disabled={isDisabled}
        onClick={() => setOpen(!isOpen)}
      >
        {iconPath ? <Icon path={iconPath} /> : null}
        <span className="filter-menu__text">{text}</span>
        {count === undefined ? null : (
          <span className="filter-menu__selected"> ({count})</span>
        )}
        <Icon path={CHEVRON} />
      </button>
      {isOpen ? (
        <div className="filter-menu__popup" role="dialog" aria-label={label}>
          {children(close)}
        </div>
      ) : null}
    </div>
  )
}
