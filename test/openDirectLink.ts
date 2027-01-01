import {act} from 'react'

export async function openDirectLink(container: Element) {
  const toggle = container.querySelector<HTMLButtonElement>(
    '.share-buttons__toggle'
  )!
  if (toggle.getAttribute('aria-expanded') !== 'true') {
    await act(async () => toggle.click())
  }
  return container
    .querySelector<HTMLInputElement>('input[aria-label="Tiesioginė nuoroda"]')!
    .value.replace(window.location.origin, '')
}
