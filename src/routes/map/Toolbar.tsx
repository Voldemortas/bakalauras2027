import {Icon} from 'src/routes/common/Icon.tsx'

export type PaintTool = 'brush' | 'eraser'

export const TOOL_NAMES = {
  brush: 'Teptukas',
  eraser: 'Trintukas',
  'select-polygon': 'Žymėjimas poligonu',
  'unselect-polygon': 'Nužymėjimas poligonu',
}

const TOOLS: {tool: PaintTool; path: string}[] = [
  {
    tool: 'brush',
    path: 'M7 14c-1.7 0-3 1.3-3 3 0 1.3-1.2 2-2 2 .9 1.2 2.500 2 4 2 2.200 0 4-1.800 4-4 0-1.700-1.300-3-3-3Zm13.700-9.400-1.300-1.300a1 1 0 0 0-1.400 0L9 12.300 11.800 15l8.900-9a1 1 0 0 0 0-1.400Z',
  },
  {
    tool: 'eraser',
    path: 'm16.200 3.600 4.900 4.900a2 2 0 0 1 0 2.800L13.400 19H21v2H8.200l-5.300-5.300a2 2 0 0 1 0-2.800L13.400 3.600a2 2 0 0 1 2.800 0ZM4.300 14.300 9 19h1.600l3.900-3.900-6-6-4.200 4.200v1Z',
  },
]

const UNDO =
  'M12.500 8c-2.650 0-5.050 1-6.900 2.600L2 7v9h9l-3.600-3.600c1.4-1.2 3.2-1.9 5.100-1.9 3.500 0 6.500 2.3 7.600 5.500l2.400-.8C21.100 11 17.200 8 12.500 8Z'
const REDO =
  'M18.400 10.600C16.500 9 14.100 8 11.500 8c-4.600 0-8.600 3-10 7.2l2.400.8c1-3.200 4-5.500 7.600-5.500 2 0 3.700.7 5.100 1.9L13 16h9V7l-3.600 3.600Z'

export function Toolbar({
  activeTool,
  onSelect,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: {
  activeTool: PaintTool | null
  onSelect: (tool: PaintTool) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}) {
  const historyButton = (
    label: string,
    path: string,
    isEnabled: boolean,
    onClick: () => void
  ) => (
    <button
      className="button toolbar__button"
      type="button"
      aria-label={label}
      title={label}
      disabled={!isEnabled}
      onClick={onClick}
    >
      <Icon path={path} />
    </button>
  )

  return (
    <div
      className="map-card toolbar"
      role="toolbar"
      aria-label="Įrankiai"
      aria-orientation="vertical"
    >
      {TOOLS.map(({tool, path}) => (
        <button
          key={tool}
          className="button toolbar__button"
          type="button"
          aria-label={TOOL_NAMES[tool]}
          title={TOOL_NAMES[tool]}
          aria-pressed={activeTool === tool}
          onClick={() => onSelect(tool)}
        >
          <Icon path={path} />
        </button>
      ))}
      <div className="toolbar__history">
        {historyButton('Atšaukti', UNDO, canUndo, onUndo)}
        {historyButton('Pakartoti', REDO, canRedo, onRedo)}
      </div>
    </div>
  )
}
