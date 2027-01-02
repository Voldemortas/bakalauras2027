export type Step<Id extends string> = {
  id: Id
  label: string
  disabled?: boolean
}

export function StepBar<Id extends string>({
  title,
  steps,
  current,
  onSelect,
  children,
}: {
  title: string
  steps: Step<Id>[]
  current: Id
  onSelect: (id: Id) => void
  children?: React.ReactNode
}) {
  const currentIndex = steps.findIndex((step) => step.id === current)
  const previous = steps[currentIndex - 1]
  const next = steps[currentIndex + 1]

  return (
    <div className="step-bar">
      <h1 className="step-bar__title" title={title}>
        {title}
      </h1>
      <nav className="step-bar__nav" aria-label="Žingsniai">
        <ul className="step-bar__steps">
          {steps.map((step, index) => (
            <li key={step.id}>
              <button
                className="step-bar__button"
                type="button"
                onClick={() => onSelect(step.id)}
                disabled={step.disabled}
                aria-current={step.id === current ? 'step' : undefined}
              >
                {index + 1}. {step.label}
              </button>
            </li>
          ))}
        </ul>
        <div className="step-bar__pager">
          <button
            className="step-bar__button"
            type="button"
            onClick={() => previous && onSelect(previous.id)}
            disabled={!previous || previous.disabled}
          >
            Atgal
          </button>
          <button
            className="step-bar__button step-bar__button--primary"
            type="button"
            onClick={() => next && onSelect(next.id)}
            disabled={!next || next.disabled}
          >
            Pirmyn
          </button>
        </div>
      </nav>
      {children}
    </div>
  )
}
