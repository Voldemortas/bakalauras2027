import type {ButtonHTMLAttributes} from 'react'
import {renderMarkup} from './markup.tsx'

type LegendFilterProps = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'disabled' | 'onClick'
> & {
  color: string
  label: string
  count: number
  isPicked: boolean
  isOutlined?: boolean
}

export function LegendFilter({
  color,
  label,
  count,
  isPicked,
  isOutlined,
  ...button
}: LegendFilterProps) {
  return (
    <button
      className="map-viewer__legend map-viewer__filter"
      type="button"
      aria-pressed={isPicked}
      {...button}
    >
      <span
        className={
          isOutlined
            ? 'map-viewer__swatch map-viewer__swatch--outlined'
            : 'map-viewer__swatch'
        }
        style={{background: color}}
      />
      <span className="map-viewer__legend-label">{renderMarkup(label)}</span>
      <span className="map-viewer__count" title="Punktų skaičius">
        {count}
      </span>
    </button>
  )
}
