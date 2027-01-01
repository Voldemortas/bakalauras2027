import type {ComponentProps} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {isSvgUrl} from 'src/routes/base/parseBaseSvg.ts'
import {readBaseSvg} from 'src/routes/base/readBaseSvg.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {contentTypes, NO_STORE} from 'src/routes/common/responses.ts'
import type {BunRequest} from 'src/routes/types.ts'
import {getVisibleMap} from './getMapViewParams.ts'
import {MapCanvas} from './MapCanvas.tsx'
import type {MapBase} from './mapDraft.ts'
import {mapOutlines} from './mapOutlines.ts'
import {withNoData} from './noData.ts'
import {paintedRegions} from './paintedRegions.ts'

const XHTML_NAMESPACE = 'http://www.w3.org/1999/xhtml'

const CHARACTERS_NOT_ALLOWED_IN_XML =
  /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu

const HEADERS = {
  'Content-Type': contentTypes.svg,
  'Cache-Control': NO_STORE,
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy':
    "default-src 'none'; img-src * data:; style-src 'unsafe-inline'",
}

async function loadBaseSvg(url: string) {
  const response = isSvgUrl(url) ? await fetch(url) : null
  const svg = response?.ok ? readBaseSvg(await response.text()) : null
  if (!svg?.viewBox) throw new Error(`Cannot load the base SVG: ${url}`)
  return {...svg, viewBox: svg.viewBox}
}

type MapSvgProps = Pick<
  ComponentProps<typeof MapCanvas>,
  | 'svgUrl'
  | 'transform'
  | 'painted'
  | 'title'
  | 'legends'
  | 'legendKeys'
  | 'legendArea'
  | 'selectedRegion'
> & {regions: MapBase['regions']}

export async function mapSvgResponse({regions, ...props}: MapSvgProps) {
  const svg = await loadBaseSvg(props.svgUrl)

  const markup = renderToStaticMarkup(
    <MapCanvas
      {...props}
      photoUrl=""
      viewBox={svg.viewBox}
      outlines={mapOutlines(svg, regions)}
    />
  )
    .replace(/<foreignObject[^>]*><div/, `$& xmlns="${XHTML_NAMESPACE}"`)
    .replace(CHARACTERS_NOT_ALLOWED_IN_XML, '')

  return new Response(markup, {headers: HEADERS})
}

export async function handleGeneratedSvg(req: BunRequest) {
  const record = getVisibleMap(req)
  if (!record) return renderNotFound(req)
  const {map, base} = record
  const {painted, legends} = withNoData({
    isShown: map.showNoData,
    painted: paintedRegions(map.legends),
    legends: map.legends,
    regions: base.regions,
  })

  return mapSvgResponse({
    svgUrl: base.svgUrl,
    regions: base.regions,
    transform: map.transform,
    painted,
    title: map.name,
    legends,
    legendArea: base.legendArea,
  })
}
