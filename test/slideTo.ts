import {act} from 'react'

export function slideTo(field: HTMLInputElement, value: number) {
  const prototype = Object.getPrototypeOf(field)
  return act(async () => {
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(
      field,
      String(value)
    )
    field.dispatchEvent(new Event('input', {bubbles: true}))
    field.dispatchEvent(new Event('change', {bubbles: true}))
  })
}
