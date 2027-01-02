import type {ReactNode, Ref} from 'react'

export function Workspace({
  label,
  rail,
  controls,
  canvasRef,
  children,
}: {
  label: string
  rail: ReactNode
  controls?: ReactNode
  canvasRef?: Ref<HTMLDivElement>
  children: ReactNode
}) {
  return (
    <section className="workspace" aria-label={label}>
      <div className="workspace__viewport">
        {controls ? (
          <div className="workspace__controls">{controls}</div>
        ) : null}
        <div className="workspace__canvas zoom__viewport" ref={canvasRef}>
          {children}
        </div>
      </div>
      <div className="workspace__rail">{rail}</div>
    </section>
  )
}
