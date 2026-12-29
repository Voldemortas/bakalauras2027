import {useMemo, useState} from 'react'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import type {MapBase} from './mapDraft.ts'
import {mapOutlines} from './mapOutlines.ts'

type Options = {
  base: Pick<MapBase, 'svgUrl' | 'regions'>
  matches: (regionId: string, filters: string[]) => boolean
}

export function useRegionViewer({base, matches}: Options) {
  const loaded = useLoadSvg(base.svgUrl)
  const {viewportRef, ...zoomControls} = useZoom()
  const [filters, setFilters] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const svg = loaded?.svg
  const outlines = useMemo(
    () => (svg ? mapOutlines(svg, base.regions) : []),
    [svg, base.regions]
  )

  const toggleFilter = (value: string) => {
    const next = filters.includes(value)
      ? filters.filter((other) => other !== value)
      : [...filters, value]
    setFilters(next)
    if (selectedId && !matches(selectedId, next)) setSelectedId(null)
  }

  return {
    isLoaded: loaded !== null,
    viewBox: svg?.viewBox,
    viewportRef,
    zoomControls,
    style: zoomedSize(zoomControls.zoom),
    filters,
    toggleFilter,
    outlines: outlines.filter(({id}) => matches(id, filters)),
    selected: base.regions.find(({id}) => id === selectedId),
    toggleSelected: (regionId: string) =>
      setSelectedId((current) => (current === regionId ? null : regionId)),
    deselect: () => setSelectedId(null),
  }
}
