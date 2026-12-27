import type {RefObject} from 'react'

const SPECIAL_CHARS = [
  {label: '·', title: 'long'},
  {label: '.', title: 'short'},
  {label: "'", title: 'palatalised'},
  {label: '’', title: 'reduced'},
  {label: 'α', title: 'reduced a'},
  {label: 'æ', title: 'æ'},
  {label: 'ə', title: 'reduced ephetentic e'},
  {label: 'э', title: 'backened e'},
  {label: 'ɜ', title: 'backened ė'},
  {label: 'ι', title: 'reduced very open i'},
  {label: 'ы', title: 'backened i'},
  {label: 'ɔ', title: 'less labialised lax o'},
  {label: 'ν', title: 'reduced very open u'},
  {label: '◌̀', title: 'gravis'},
  {label: '◌́', title: 'acute'},
  {label: '◌̃', title: 'circumflex'},
  {label: '◌̂', title: 'broken'},
  {label: '◌ᷤ', title: 's'},
  {label: '◌ᷦ', title: 'z'},
  {label: '◌ͦ', title: 'oa'},
  {label: '◌̣', title: ''},
  {label: '◌̤', title: ''},
  {label: '◌̱', title: ''},
]

export function SpecialCharButtons({
  fallbackRef,
}: {
  fallbackRef: RefObject<HTMLInputElement | null>
}) {
  const insertChar = (char: string) => {
    const focused =
      document.activeElement instanceof HTMLInputElement
        ? document.activeElement
        : null
    const input = focused ?? fallbackRef.current
    if (!input) return
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? input.value.length
    const next = input.value.slice(0, start) + char + input.value.slice(end)
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )?.set
    setter?.call(input, next)
    input.dispatchEvent(new Event('input', {bubbles: true}))
    const pos = start + char.length
    input.focus()
    input.setSelectionRange(pos, pos)
  }

  return (
    <div className="map-legend__chars">
      {SPECIAL_CHARS.map((char) => (
        <button
          key={char.label + char.title}
          className="button map-legend__char"
          type="button"
          title={char.title}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            insertChar(
              char.label.startsWith('◌') ? char.label.slice(1) : char.label
            )
          }
        >
          {char.label}
        </button>
      ))}
    </div>
  )
}
