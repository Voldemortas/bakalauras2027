export function tickedSteps(container: Element): string[] {
  return Array.from(
    container.querySelectorAll('.step-bar__steps button[data-marker="✓"]'),
    (step) => step.textContent
  )
}
