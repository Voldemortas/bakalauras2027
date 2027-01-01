import type {ReactNode, Ref} from 'react'

export function Workspace({
  label,
  title,
  rail,
  controls,
  canvasRef,
  children,
}: {
  label: string
  title: string
  rail: ReactNode
  controls?: ReactNode
  canvasRef?: Ref<HTMLDivElement>
  children: ReactNode
}) {
  return (
    <section className="workspace" aria-label={label}>
      <div className="workspace__rail">{rail}</div>
      <div className="workspace__viewport">
        <div className="workspace__header">
          <h2 className="heading">{title}</h2>
          {controls}
        </div>
        <div className="workspace__canvas zoom__viewport" ref={canvasRef}>
          {children}
        </div>
      </div>
    </section>
  )
}
