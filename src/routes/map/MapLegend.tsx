import type {CSSProperties} from 'react'
import {areaRect, type LegendArea} from 'src/routes/base/legendArea.ts'
import type {ViewBox} from 'src/routes/base/parseBaseSvg.ts'
import {renderMarkup} from './markup.tsx'
import type {LegendValue} from './useMapDraft.tsx'

const LAYOUT_MAP_WIDTH = 1000
const BACKGROUND = 'rgba(255, 255, 255, 0.9)'

const BOX: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: '8px',
  height: '100%',
  boxSizing: 'border-box',
  padding: '8px',
  fontFamily: 'Tahoma, sans-serif',
  color: '#111',
  lineHeight: 1.2,
}

const TITLE: CSSProperties = {
  maxWidth: '100%',
  margin: 0,
  padding: '2px 4px',
  background: BACKGROUND,
  fontSize: '22px',
  fontWeight: 'normal',
  overflowWrap: 'anywhere',
}

const LIST: CSSProperties = {
  flex: 1,
  alignSelf: 'stretch',
  minHeight: 0,
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'flex',
  flexDirection: 'column',
  flexWrap: 'wrap',
  alignContent: 'flex-start',
  alignItems: 'flex-start',
  columnGap: '12px',
  fontSize: '18px',
}

const ITEM: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
  maxWidth: 'min(220px, 100%)',
  boxSizing: 'border-box',
  padding: '3px 4px',
  background: BACKGROUND,
}

const SWATCH: CSSProperties = {
  flexShrink: 0,
  width: '20px',
  height: '20px',
  border: '1px solid #333',
  boxSizing: 'border-box',
}

const LABEL: CSSProperties = {minWidth: 0, overflowWrap: 'anywhere'}

export function MapLegend({
  title,
  legends,
  area,
  viewBox,
}: {
  title: string
  legends: LegendValue[]
  area: LegendArea
  viewBox: ViewBox
}) {
  if (!legends.length) return null
  const {x, y, width, height} = areaRect(area, viewBox)
  const scale = viewBox.width / LAYOUT_MAP_WIDTH

  return (
    <g aria-label="Sugeneruota legenda">
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        fill="none"
        stroke="#333"
        vectorEffect="non-scaling-stroke"
      />
      <foreignObject
        transform={`translate(${x} ${y}) scale(${scale})`}
        width={width / scale}
        height={height / scale}
        pointerEvents="none"
      >
        <div style={BOX}>
          <h3 style={TITLE}>{renderMarkup(title || 'Legenda')}</h3>
          <ul style={LIST}>
            {legends.map((value) => (
              <li key={value.id} style={ITEM}>
                <span style={{...SWATCH, background: value.color}} />
                <span style={LABEL}>{renderMarkup(value.label || '—')}</span>
              </li>
            ))}
          </ul>
        </div>
      </foreignObject>
    </g>
  )
}
