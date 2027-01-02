import type {ReactNode} from 'react'
import {ExpandableTitle} from './ExpandableTitle.tsx'

export type Step<Id extends string> = {
  id: Id
  label: string
  disabled?: boolean
  done?: boolean
}

export function StepBar<Id extends string>({
  code,
  title,
  steps,
  current,
  onSelect,
  children,
}: {
  code?: string
  title: ReactNode
  steps: Step<Id>[]
  current: Id
  onSelect: (id: Id) => void
  children?: ReactNode
}) {
  return (
    <div className="step-bar">
      <div className="step-bar__heading">
        {code ? (
          <span className="map-viewer__code viewer-header__chip">{code}</span>
        ) : null}
        <ExpandableTitle>{title}</ExpandableTitle>
      </div>
      <nav className="step-bar__nav" aria-label="Žingsniai">
        <ul className="step-bar__steps">
          {steps.map((step, index) => (
            <li key={step.id}>
              <button
                className="step-bar__button"
                type="button"
                data-marker={step.done && step.id !== current ? '✓' : index + 1}
                onClick={() => onSelect(step.id)}
                disabled={step.disabled}
                aria-current={step.id === current ? 'step' : undefined}
              >
                {step.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </div>
  )
}
