import {useLayoutEffect, useRef, useState, type ReactNode} from 'react'

export function ExpandableTitle({children}: {children: ReactNode}) {
  const textRef = useRef<HTMLSpanElement>(null)
  const [isExpanded, setExpanded] = useState(false)
  const [isOverflowing, setOverflowing] = useState(false)
  const isClipped = isExpanded || isOverflowing

  useLayoutEffect(() => {
    if (isExpanded) return
    const text = textRef.current!
    const measure = () => setOverflowing(text.scrollWidth > text.clientWidth)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(text)
    return () => observer.disconnect()
  })

  const toggle = () => {
    if (isClipped && !window.getSelection()?.toString()) {
      setExpanded(!isExpanded)
    }
  }
  const className = [
    'heading map-viewer__title viewer-header__name',
    isClipped && 'viewer-header__name--clipped',
    isExpanded && 'viewer-header__name--expanded',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <h1
      className={className}
      tabIndex={isClipped ? 0 : undefined}
      onClick={toggle}
      onKeyDown={(event) => {
        if (event.key === 'Enter') toggle()
      }}
    >
      <span
        className="viewer-header__name-text"
        ref={textRef}
        aria-hidden="true"
      >
        {children}
      </span>
      <span className="viewer-header__name-spoken">{children}</span>
    </h1>
  )
}
