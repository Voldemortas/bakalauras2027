import {Icon} from 'src/routes/common/Icon.tsx'
import {Tool} from './tool.ts'

export const TOOL_NAMES = {
  [Tool.Pan]: 'Stumdymas',
  [Tool.Brush]: 'Teptukas',
  [Tool.Eraser]: 'Trintukas',
  [Tool.Wand]: 'Stebuklinga lazdelė',
  [Tool.Lasso]: 'Lasas',
  [Tool.Polygon]: 'Daugiakampis',
}

const TOOLS: {tool: Tool; path: string}[] = [
  {
    tool: Tool.Pan,
    path: 'M13 6v5h5V7.750L22.250 12 18 16.250V13h-5v5h3.250L12 22.250 7.750 18H11v-5H6v3.250L1.750 12 6 7.750V11h5V6H7.750L12 1.750 16.250 6H13Z',
  },
  {
    tool: Tool.Brush,
    path: 'M7 14c-1.7 0-3 1.3-3 3 0 1.3-1.2 2-2 2 .9 1.2 2.500 2 4 2 2.200 0 4-1.800 4-4 0-1.700-1.300-3-3-3Zm13.700-9.400-1.300-1.300a1 1 0 0 0-1.400 0L9 12.300 11.800 15l8.900-9a1 1 0 0 0 0-1.400Z',
  },
  {
    tool: Tool.Eraser,
    path: 'm16.200 3.600 4.900 4.900a2 2 0 0 1 0 2.800L13.400 19H21v2H8.200l-5.300-5.300a2 2 0 0 1 0-2.800L13.400 3.600a2 2 0 0 1 2.800 0ZM4.300 14.300 9 19h1.600l3.900-3.900-6-6-4.200 4.200v1Z',
  },
  {
    tool: Tool.Wand,
    path: 'm14.500 8 1.500 1.500L4.500 21 3 19.500 14.500 8ZM17 2l1 2.500L20.500 5.500 18 6.500 17 9l-1-2.500L13.500 5.500 16 4.500 17 2ZM8 3l.7 1.800L10.500 5.500l-1.800.7L8 8l-.7-1.800L5.500 5.500l1.800-.7L8 3Zm12 9 .7 1.800 1.800.7-1.800.7L20 17l-.7-1.800-1.800-.7 1.800-.7L20 12Z',
  },
  {
    tool: Tool.Lasso,
    path: 'M12 3c5.500 0 10 3.100 10 7s-4.500 7-10 7c-.700 0-1.400-.100-2.100-.200-.300 2.400-1.900 4.200-4.400 4.200H4v-2h1.500c1.300 0 2.200-.800 2.400-2.100C4.400 15.700 2 13.100 2 10c0-3.900 4.500-7 10-7Zm0 2c-4.600 0-8 2.400-8 5s3.400 5 8 5 8-2.400 8-5-3.400-5-8-5Z',
  },
  {
    tool: Tool.Polygon,
    path: 'M12 2 22 9.300 18.200 21H5.800L2 9.300 12 2Zm0 2.500L4.400 10l2.900 9h9.4l2.900-9L12 4.500Z',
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
  activeTool: Tool
  onSelect: (tool: Tool) => void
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
