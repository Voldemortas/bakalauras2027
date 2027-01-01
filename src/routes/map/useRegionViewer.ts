import {useMemo, useState, type Dispatch, type SetStateAction} from 'react'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'
import {zoomedSize} from 'src/routes/base/zoomedSize.ts'
import {useZoom} from 'src/routes/common/useZoom.ts'
import type {MapBase} from './mapDraft.ts'
import {mapOutlines} from './mapOutlines.ts'

export type Selection = [string | null, Dispatch<SetStateAction<string | null>>]

type Options = {
  base: Pick<MapBase, 'svgUrl' | 'regions'>
  matches: (regionId: string, filters: string[]) => boolean
  initialSelected?: string
  selection?: Selection
}

export function useRegionViewer({
  base,
  matches,
  initialSelected,
  selection,
}: Options) {
  const loaded = useLoadSvg(base.svgUrl)
  const {viewportRef, ...zoomControls} = useZoom({source: base.svgUrl})
  const [filters, setFilters] = useState<string[]>([])
  const ownSelection = useState<string | null>(initialSelected ?? null)
  const [selectedId, setSelectedId] = selection ?? ownSelection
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
