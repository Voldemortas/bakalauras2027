import {Icon} from 'src/routes/common/Icon.tsx'
import {plainText, renderMarkup} from './markup.tsx'
import {Tool, type PaintTool} from './tool.ts'
import type {LegendValue, PaintedRegions} from './useMapDraft.tsx'

const EYE =
  'M12 5C6.5 5 2.7 9.6 1.5 12c1.2 2.4 5 7 10.500 7s9.3-4.600 10.500-7C21.300 9.600 17.500 5 12 5Zm0 11.500a4.500 4.500 0 1 1 0-9 4.500 4.500 0 0 1 0 9Zm0-2a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z'
const EYE_OFF =
  'M3.400 2 2 3.400l3.300 3.300C3.400 8.300 2.100 10.400 1.500 12c1.2 2.4 5 7 10.500 7 1.800 0 3.400-.5 4.800-1.3l3.800 3.900 1.4-1.4L3.400 2ZM12 16.500a4.500 4.500 0 0 1-4.200-6.100l1.700 1.700a2.500 2.500 0 0 0 2.400 2.400l1.700 1.700c-.5.200-1 .3-1.600.3Zm0-11.500c-1 0-2 .2-2.8.5l2 2h.8a4.500 4.500 0 0 1 4.500 4.500v.8l2.9 2.9c1.600-1.400 2.600-2.900 3.100-3.700-1.200-2.400-5-7-10.500-7Z'

const MODE_HINTS = {
  [Tool.Brush]: {
    partial: 'Prideda pasirinktą reikšmę, kitos lieka',
    full: 'Palieka tik pasirinktą reikšmę',
  },
  [Tool.Eraser]: {
    partial: 'Pašalina pasirinktą reikšmę, kitos lieka',
    full: 'Pašalina visas reikšmes',
  },
}

export function Palette({
  tool,
  legends,
  painted,
  regionIds,
  activeId,
  onActivate,
  hiddenIds,
  onHiddenChange,
  isReplacing,
  onReplacingChange,
}: {
  tool: PaintTool
  legends: LegendValue[]
  painted: PaintedRegions
  regionIds: string[]
  activeId: string
  onActivate: (valueId: string) => void
  hiddenIds: string[]
  onHiddenChange: (valueIds: string[]) => void
  isReplacing: boolean
  onReplacingChange: (isReplacing: boolean) => void
}) {
  const paintedCount = regionIds.filter((id) => painted[id]?.length).length

  const modeButton = (target: boolean, label: string) => (
    <button
      className="button"
      type="button"
      title={MODE_HINTS[tool][target ? 'full' : 'partial']}
      aria-pressed={isReplacing === target}
      onClick={() => onReplacingChange(target)}
    >
      {label}
    </button>
  )

  return (
    <div className="map-card palette" role="group" aria-label="Paletė">
      <span className="map-label">Paletė / sluoksniai:</span>
      <ul className="palette__list">
        {legends.map((value, index) => {
          const name = value.label || `Reikšmė ${index + 1}`
          const isActive = value.id === activeId
          const isHidden = hiddenIds.includes(value.id)
          const eyeLabel = `${isHidden ? 'Rodyti' : 'Slėpti'} ${plainText(name)}`
          const className = [
            'palette__item',
            isActive && 'palette__item--active',
            isHidden && 'palette__item--hidden',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <li key={value.id} className={className}>
              <button
                className="palette__value"
                type="button"
                aria-pressed={isActive}
                onClick={() => onActivate(value.id)}
              >
                <span
                  className="palette__swatch"
                  style={{background: value.color}}
                />
                <span className="palette__name">{renderMarkup(name)}</span>
                <span className="palette__count" title="Regionų su šia reikšme">
                  {
                    regionIds.filter((id) => painted[id]?.includes(value.id))
                      .length
                  }
                </span>
              </button>
              <button
                className="palette__eye"
                type="button"
                aria-label={eyeLabel}
                title={eyeLabel}
                onClick={() =>
                  onHiddenChange(
                    isHidden
                      ? hiddenIds.filter((id) => id !== value.id)
                      : [...hiddenIds, value.id]
                  )
                }
              >
                <Icon path={isHidden ? EYE_OFF : EYE} />
              </button>
            </li>
          )
        })}
      </ul>
      <div className="palette__mode" role="group" aria-label="Režimas">
        <span className="map-label">Režimas:</span>
        {modeButton(false, 'Dalinis')}
        {modeButton(true, 'Pilnas')}
      </div>
      <span
        className="palette__counter"
        title="Nudažyta regionų / visi regionai"
      >
        {paintedCount} / {regionIds.length}
      </span>
    </div>
  )
}
