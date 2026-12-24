import {useMemo, useState} from 'react'
import {escapeXml, safeSvgColor, safeSvgId} from 'src/routes/common/svg.ts'
import {
  LEGEND_W,
  LEGEND_X,
  LEGEND_Y,
  MAP_H,
  MAP_VIEWBOX,
  MAP_W,
} from './mapConstants.ts'
import {
  buildColorByValueId,
  buildStripeCombos,
  useMapData,
} from './useMapData.ts'
import {useUpload} from './useUpload.tsx'

export function PreviewWindow() {
  const {data} = useUpload()
  const {points, regions, error} = useMapData()
  const [showImage, setShowImage] = useState(true)

  const legendValues = data.legendSets.flatMap((set) => set.values)

  const colorByValueId = useMemo(
    () => buildColorByValueId(legendValues),
    [legendValues]
  )

  const stripeCombos = useMemo(
    () => buildStripeCombos(data.paintedPoints),
    [data.paintedPoints]
  )

  const paintedCount = useMemo(
    () =>
      Object.values(data.paintedPoints).filter((values) => values.length > 0)
        .length,
    [data.paintedPoints]
  )

  return (
    <section className="upload-panel" aria-label="Peržiūra">
      <h2 className="upload-heading">Peržiūra</h2>
      {error ? (
        <p className="upload-text upload-text--alert" role="alert">
          {error}
        </p>
      ) : null}

      <div className="upload-card upload-preview__bar">
        <p className="upload-text upload-preview__item">
          <strong className="upload-preview__term">Pavadinimas:</strong>{' '}
          {data.mapName || '—'}
        </p>
        <p className="upload-text upload-preview__item">
          <strong className="upload-preview__term">Nudažyta taškų:</strong>{' '}
          {paintedCount} / {points.length}
        </p>

        {legendValues.length === 0 ? (
          <p className="upload-text upload-preview__item">Legenda tuščia.</p>
        ) : null}

        <label className="upload-label upload-preview__toggle">
          <input
            className="upload-checkbox"
            type="checkbox"
            checked={showImage}
            onChange={(e) => setShowImage(e.target.checked)}
          />
          Rodyti įkeltą paveikslą
        </label>
        <div>
          <button
            className="upload-button upload-button--primary"
            type="button"
            onClick={() => {
              const legendX = LEGEND_X
              const legendY = LEGEND_Y
              const legendW = LEGEND_W
              const legendH = MAP_H - legendY
              const padding = Math.max(8, legendW * 0.03)
              const titleSize = Math.max(18, legendW * 0.05)
              const rowH = Math.max(
                24,
                (legendH - padding * 3 - titleSize) /
                  Math.max(legendValues.length, 1)
              )
              const swatch = Math.min(rowH * 0.7, legendW * 0.12)

              const defs = stripeCombos
                .map(([id, values]) => {
                  const rects = values
                    .map((v, i) => {
                      const h = 20 / values.length
                      const y = (i * 20) / values.length
                      const color = safeSvgColor(
                        colorByValueId.get(v) ?? '#ccc'
                      )
                      return `<rect x="0" y="${y}" width="20" height="${h}" fill="${color}" />`
                    })
                    .join('')
                  return `<pattern id="preview-stripe-${escapeXml(safeSvgId(id))}" patternUnits="userSpaceOnUse" width="20" height="20" patternTransform="rotate(45)">${rects}</pattern>`
                })
                .join('')

              const paths = regions
                .map((region) => {
                  const values = data.paintedPoints[region.pointId] ?? []
                  const fill =
                    values.length === 0
                      ? 'transparent'
                      : values.length === 1
                        ? safeSvgColor(colorByValueId.get(values[0]!) ?? '#ccc')
                        : `url(#preview-stripe-${escapeXml(safeSvgId(values.join('-')))})`
                  const fillOpacity = values.length > 0 ? 0.55 : 0
                  return `<path d="${escapeXml(region.d)}" fill="${fill}" fill-opacity="${fillOpacity}" stroke="#888" stroke-width="1" />`
                })
                .join('')

              const circles = points
                .map(
                  (p) => `<circle cx="${p.x}" cy="${p.y}" r="3" fill="#222" />`
                )
                .join('')

              const legend =
                legendValues.length === 0
                  ? ''
                  : `<g aria-label="Sugeneruota legenda">
  <rect x="${legendX}" y="${legendY}" width="${legendW}" height="${legendH}" fill="white" fill-opacity="0.9" stroke="#333" stroke-width="2" />
  <text x="${legendX + padding}" y="${legendY + padding + titleSize}" font-size="${titleSize}" font-family="Tahoma, sans-serif" fill="#111">${escapeXml(data.mapName || 'Legenda')}</text>
  ${legendValues
    .map((v, i) => {
      const rowY = legendY + padding * 2 + titleSize + i * rowH
      const label = escapeXml(v.label || '—')
      return `<g><rect x="${legendX + padding}" y="${rowY}" width="${swatch}" height="${swatch}" fill="${safeSvgColor(v.color)}" stroke="#333" stroke-width="1" /><text x="${legendX + padding + swatch + padding * 0.5}" y="${rowY + swatch * 0.8}" font-size="${Math.max(14, swatch * 0.8)}" font-family="Tahoma, sans-serif" fill="#111">${label}</text></g>`
    })
    .join('')}
</g>`

              const image =
                showImage && data.imageUrl
                  ? `<image href="${escapeXml(data.imageUrl)}" x="0" y="0" width="${MAP_W}" height="${MAP_H}" opacity="0.35" />`
                  : ''

              const transform = `translate(${data.transform.xOffset} ${data.transform.yOffset}) rotate(${data.transform.rotation}) scale(${data.transform.scaleX} ${data.transform.scaleY})`

              const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${MAP_VIEWBOX}" width="${MAP_W}" height="${MAP_H}">
  ${image}
  <g transform="${transform}" style="transform-origin:0 0">
    <defs>${defs}</defs>
    ${paths}
    ${circles}
  </g>
  ${legend}
</svg>`

              const blob = new Blob([svg], {type: 'image/svg+xml'})
              const url = URL.createObjectURL(blob)
              window.open(url, '_blank')
              setTimeout(() => URL.revokeObjectURL(url), 1000)
            }}
          >
            Eksportuoti SVG
          </button>
        </div>
      </div>

      <div className="upload-card">
        <div className="upload-map">
          {showImage && data.imageUrl ? (
            <img
              src={data.imageUrl}
              alt="Originalus žemėlapis"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'fill',
                opacity: 0.35,
                pointerEvents: 'none',
              }}
            />
          ) : null}
          <svg
            className="upload-map__base"
            viewBox={MAP_VIEWBOX}
            style={{
              position: 'relative',
              width: '100%',
              height: 'auto',
              transformOrigin: '0 0',
              transform: `translate(${(data.transform.xOffset / MAP_W) * 100}%, ${(data.transform.yOffset / MAP_H) * 100}%) rotate(${data.transform.rotation}deg) scale(${data.transform.scaleX}, ${data.transform.scaleY})`,
            }}
          >
            <defs>
              {stripeCombos.map(([id, values]) => (
                <pattern
                  key={id}
                  id={`preview-stripe-${id}`}
                  patternUnits="userSpaceOnUse"
                  width={20}
                  height={20}
                  patternTransform="rotate(45)"
                >
                  {values.map((v, i) => (
                    <rect
                      key={`${id}-${v}-${i}`}
                      x={0}
                      y={(i * 20) / values.length}
                      width={20}
                      height={20 / values.length}
                      fill={colorByValueId.get(v) ?? '#ccc'}
                    />
                  ))}
                </pattern>
              ))}
            </defs>
            {regions.map((region) => {
              const values = data.paintedPoints[region.pointId] ?? []
              const fill =
                values.length === 0
                  ? 'transparent'
                  : values.length === 1
                    ? (colorByValueId.get(values[0]!) ?? '#ccc')
                    : `url(#preview-stripe-${values.join('-')})`
              return (
                <path
                  key={region.pointId}
                  d={region.d}
                  fill={fill}
                  fillOpacity={values.length > 0 ? 0.55 : 0}
                  stroke="#888"
                  strokeWidth={1}
                >
                  <title>{region.pointId}</title>
                </path>
              )
            })}
            {points.map((point) => (
              <circle
                key={point.id}
                cx={point.x}
                cy={point.y}
                r={3}
                fill="#222"
              />
            ))}
          </svg>
          <svg
            viewBox={MAP_VIEWBOX}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            {(() => {
              if (legendValues.length === 0) return null
              const x = LEGEND_X
              const y = LEGEND_Y
              const w = LEGEND_W
              const h = MAP_H - y
              const padding = Math.max(8, w * 0.03)
              const titleSize = Math.max(18, w * 0.05)
              const rowH = Math.max(
                24,
                (h - padding * 3 - titleSize) / Math.max(legendValues.length, 1)
              )
              const swatch = Math.min(rowH * 0.7, w * 0.12)
              return (
                <g aria-label="Sugeneruota legenda">
                  <rect
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    fill="white"
                    fillOpacity={0.9}
                    stroke="#333"
                    strokeWidth={2}
                  />
                  <text
                    x={x + padding}
                    y={y + padding + titleSize}
                    fontSize={titleSize}
                    fontFamily="Tahoma, sans-serif"
                    fill="#111"
                  >
                    {data.mapName || 'Legenda'}
                  </text>
                  {legendValues.map((v, i) => {
                    const rowY = y + padding * 2 + titleSize + i * rowH
                    return (
                      <g key={v.id}>
                        <rect
                          x={x + padding}
                          y={rowY}
                          width={swatch}
                          height={swatch}
                          fill={v.color}
                          stroke="#333"
                          strokeWidth={1}
                        />
                        <text
                          x={x + padding + swatch + padding * 0.5}
                          y={rowY + swatch * 0.8}
                          fontSize={Math.max(14, swatch * 0.8)}
                          fontFamily="Tahoma, sans-serif"
                          fill="#111"
                        >
                          {v.label || '—'}
                        </text>
                      </g>
                    )
                  })}
                </g>
              )
            })()}
          </svg>
        </div>
      </div>
    </section>
  )
}
