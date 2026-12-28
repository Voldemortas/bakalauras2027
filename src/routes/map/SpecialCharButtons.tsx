import type {RefObject} from 'react'
import {
  displayedChar,
  insertedChar,
  splitChars,
} from 'src/routes/base/specialChars.ts'
import {renderMarkup} from './markup.tsx'

const FORMATS = [
  {marker: '**', name: 'Pusjuodis', sample: 'B'},
  {marker: '//', name: 'Kursyvas', sample: 'I'},
  {marker: '__', name: 'Pabrauktas', sample: 'U'},
  {marker: '^^', name: 'Viršutinis indeksas', sample: '2', base: 'x'},
  {marker: ',,', name: 'Apatinis indeksas', sample: '2', base: 'x'},
]

export function SpecialCharButtons({
  chars,
  fallbackRef,
}: {
  chars: string
  fallbackRef: RefObject<HTMLInputElement | null>
}) {
  const insert = (before: string, after?: string) => {
    const focused =
      document.activeElement instanceof HTMLInputElement &&
      document.activeElement.type === 'text'
        ? document.activeElement
        : null
    const input = focused ?? fallbackRef.current
    if (!input) return
    const start = input.selectionStart ?? input.value.length
    const end = input.selectionEnd ?? input.value.length
    const selected = after === undefined ? '' : input.value.slice(start, end)
    const inserted = before + selected + (after ?? '')
    const next = input.value.slice(0, start) + inserted + input.value.slice(end)
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value'
    )?.set
    setter?.call(input, next)
    input.dispatchEvent(new Event('input', {bubbles: true}))
    const pos = start + (after && !selected ? before.length : inserted.length)
    input.focus()
    input.setSelectionRange(pos, pos)
  }

  return (
    <div className="map-legend__chars">
      {FORMATS.map(({marker, name, sample, base}) => (
        <button
          key={marker}
          className="button map-legend__format"
          type="button"
          aria-label={name}
          title={`${name}: ${marker}tekstas${marker}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => insert(marker, marker)}
        >
          {base}
          {renderMarkup(marker + sample + marker)}
        </button>
      ))}
      {[...new Set(splitChars(chars))].map((char) => (
        <button
          key={char}
          className="button map-legend__char"
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => insert(insertedChar(char))}
        >
          {renderMarkup(displayedChar(char))}
        </button>
      ))}
    </div>
  )
}
