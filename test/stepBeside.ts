export function stepBeside(
  container: Element,
  offset: number
): HTMLButtonElement {
  const steps = Array.from(
    container.querySelectorAll<HTMLButtonElement>('.step-bar__steps button')
  )
  const current = steps.findIndex((step) => step.hasAttribute('aria-current'))
  return steps[current + offset]!
}
