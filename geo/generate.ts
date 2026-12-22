import {Delaunay} from 'd3-delaunay'
import polygonClipping from 'polygon-clipping'
import {JSDOM} from 'jsdom'

type Region = {id: string; polygon: [number, number][]}
type Point = {x: number; y: number; region: string; pointId: string}

const CONFIG = {
  baseRegion: 'mainland',
  otherRegions: [
    {id: 'spit', points: ['kp_282', 'kp_385']},
    {id: 'region-kp-803', points: ['kp_803']},
    {id: 'region-kp-804', points: ['kp_804']},
    {id: 'region-kp-805', points: ['kp_805']},
    {id: 'region-kp-806', points: ['kp_806']},
    {id: 'region-kp-811', points: ['kp_811']},
    {id: 'region-kp-812', points: ['kp_812']},
    {id: 'region-kp-801-802', points: ['kp_801', 'kp_802']},
  ],
} as const
const GEO_DIR = import.meta.dir
const ARTIFACTS_DIR = `${import.meta.dir}/../artifacts`
const SURVEY_POINT_REGEX = /^kp_/

const svgText = await Bun.file(`${GEO_DIR}/base.svg`).text()
const svgDocument = new JSDOM(svgText, {contentType: 'image/svg+xml'}).window
  .document

const existingOtherRegions = CONFIG.otherRegions.filter(({id}) =>
  svgDocument.getElementById(id)
)
const missingOtherRegions = CONFIG.otherRegions.filter(
  ({id}) => !svgDocument.getElementById(id)
)
if (missingOtherRegions.length) {
  console.warn(
    'Skipping missing regions:',
    missingOtherRegions.map(({id}) => id).join(', ')
  )
}

const regions: Region[] = [
  {
    id: CONFIG.baseRegion,
    polygon: getPolygonById(svgDocument, CONFIG.baseRegion),
  },
  ...existingOtherRegions.map(({id}) => ({
    id,
    polygon: getPolygonById(svgDocument, id),
  })),
]

const surveyPoints = [...svgDocument.querySelectorAll('circle')].filter(
  ({id}) => SURVEY_POINT_REGEX.test(id)
)

function getPointMeta(circle: Element) {
  return {
    id: circle.getAttribute('id') ?? '',
    x: Number(circle.getAttribute('cx')),
    y: Number(circle.getAttribute('cy')),
    name: circle.querySelector('desc')?.textContent?.trim() ?? '',
  }
}

function escapeTomlString(value: string) {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('"', '\\"')
    .replaceAll('\n', '\\n')
    .replaceAll('\r', '\\r')
    .replaceAll('\t', '\\t')
}

function generatePointsToml(circles: Element[]) {
  return circles
    .map(getPointMeta)
    .map(
      ({id, x, y, name}) =>
        `[[point]]\nid = "${escapeTomlString(id)}"\nx = ${x}\ny = ${y}\nname = "${escapeTomlString(name)}"\n`
    )
    .join('\n')
}

const nonMainlandPoints = existingOtherRegions.flatMap(({points}) => [
  ...points,
])
const mainlandPoints = surveyPoints
  .map(({id}) => id)
  .filter(
    (point) =>
      !nonMainlandPoints.includes(point as (typeof nonMainlandPoints)[0])
  )

const points: Point[] = [
  ...mainlandPoints.map(getRegionPointsCallback('mainland')),
  ...existingOtherRegions.flatMap(({id, points: regionPoints}) =>
    regionPoints.map(getRegionPointsCallback(id))
  ),
]

function parsePathD(d: string): [number, number][] {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g)
  if (!tokens || tokens.length === 0) return []

  let i = 0
  let command = tokens[i++]!
  if (command !== 'm' && command !== 'M') {
    throw new Error(`Expected path to start with 'm' or 'M', got '${command}'`)
  }

  let x = Number(tokens[i++])
  let y = Number(tokens[i++])
  const points: [number, number][] = [[x, y]]
  command = command === 'm' ? 'l' : 'L'

  while (i < tokens.length) {
    const token = tokens[i]!
    if (/[a-zA-Z]/.test(token)) {
      command = token
      i++
      if (command === 'z' || command === 'Z') continue
    }

    if (command === 'l' || command === 'L') {
      const dx = Number(tokens[i++])
      const dy = Number(tokens[i++])
      if (command === 'l') {
        x += dx
        y += dy
      } else {
        x = dx
        y = dy
      }
      points.push([x, y])
    } else if (command === 'h' || command === 'H') {
      const dx = Number(tokens[i++])
      x = command === 'h' ? x + dx : dx
      points.push([x, y])
    } else if (command === 'v' || command === 'V') {
      const dy = Number(tokens[i++])
      y = command === 'v' ? y + dy : dy
      points.push([x, y])
    } else if (command === 'm' || command === 'M') {
      const nx = Number(tokens[i++])
      const ny = Number(tokens[i++])
      if (command === 'm') {
        x += nx
        y += ny
      } else {
        x = nx
        y = ny
      }
      points.push([x, y])
      command = command === 'm' ? 'l' : 'L'
    } else {
      throw new Error(
        `Unsupported path command '${command}' in: ${d.slice(0, 60)}`
      )
    }
  }

  return points
}

function getPolygonById(doc: Document, id: string): [number, number][] {
  const d = (
    doc.getElementById(id) as unknown as SVGPathElement | null
  )?.getAttribute('d')
  if (!d) throw new Error(`Missing path d for id="${id}"`)
  return parsePathD(d)
}

function getRegionPointsCallback(regionId: string): (pointId: string) => Point {
  return (pointId) => {
    const point = surveyPoints.find(({id}) => id === pointId)
    if (!point)
      throw new Error(`Missing point "${pointId}" for region "${regionId}"`)
    return {
      region: regionId,
      x: +point.getAttribute('cx')!,
      y: +point.getAttribute('cy')!,
      pointId,
    }
  }
}

const [minx, miny, maxx, maxy] = getBounds(regions)

const generatedPaths = regions.flatMap((cur) => {
  const regionPoints = points.filter(({region}) => region === cur.id)
  const voronoiDiagram = Delaunay.from(
    regionPoints,
    ({x}) => x,
    ({y}) => y
  ).voronoi([minx, miny, maxx, maxy])

  return regionPoints.flatMap((point, i) => {
    const cell = voronoiDiagram.cellPolygon(i)
    if (!cell) return []
    return polygonClipping
      .intersection([[cell as [number, number][]]], [[cur.polygon]])
      .flatMap((piece) =>
        piece.map((path) => ({
          id: point.pointId,
          path: drawPath(path as [number, number][]),
        }))
      )
  })
})

function drawPath(polygon: [number, number][]): string {
  return `M${polygon.map((p) => p.join(',')).join('L')}Z`
}

function getBounds(items: Region[]): [number, number, number, number] {
  const xs: number[] = []
  const ys: number[] = []
  for (const r of items) {
    for (const [x, y] of r.polygon) {
      xs.push(x)
      ys.push(y)
    }
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

function generateSVG() {
  const paths = generatedPaths
    .map(
      ({id, path}) =>
        `  <path id="${id.replace(/^kp/, 'r')}" d="${path}" class="surveyCell" />`
    )
    .join('\n')

  return `<svg
  width="${maxx - minx}"
  height="${maxy - miny}"
  viewBox="${minx} ${miny} ${maxx - minx} ${maxy - miny}"
  xmlns="http://www.w3.org/2000/svg">
  <style>
    .surveyCell {
      fill: transparent;
      stroke: #c0c0c0;
      stroke-width: 1px;
    }
  </style>
${paths}
</svg>
`
}

await Bun.$`mkdir -p ${ARTIFACTS_DIR}`
await Bun.write(`${ARTIFACTS_DIR}/map.svg`, generateSVG())
await Bun.write(
  `${ARTIFACTS_DIR}/points.toml`,
  generatePointsToml(surveyPoints)
)
console.log(`Wrote artifacts/map.svg (${generatedPaths.length} cells)`)
console.log(`Wrote artifacts/points.toml (${surveyPoints.length} points)`)
