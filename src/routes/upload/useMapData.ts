import {useEffect, useState} from 'react'

export type MapPoint = {id: string; x: number; y: number; name: string}
export type RegionPath = {pointId: string; d: string}
export type LegendValueLike = {id: string; color: string}

export function buildColorByValueId(values: LegendValueLike[]) {
  return new Map(values.map((v) => [v.id, v.color]))
}

export function buildStripeCombos(paintedPoints: Record<string, string[]>) {
  const combos = new Map<string, string[]>()
  for (const values of Object.values(paintedPoints)) {
    if (values.length > 1) combos.set(values.join('-'), values)
  }
  return [...combos.entries()]
}

export function parseMapPaths(svg: string): RegionPath[] {
  const paths: RegionPath[] = []
  const re = /<path\s+id="(r_[^"]+)"\s+d="([^"]+)"/g
  for (const match of svg.matchAll(re)) {
    const regionId = match[1]!
    const d = match[2]!
    paths.push({pointId: regionId.replace(/^r_/, 'kp_'), d})
  }
  return paths
}

export function useMapData() {
  const [points, setPoints] = useState<MapPoint[]>([])
  const [regions, setRegions] = useState<RegionPath[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch('/assets/points.json').then((r) => {
        if (!r.ok) throw new Error('points')
        return r.json() as Promise<MapPoint[]>
      }),
      fetch('/assets/map.svg').then((r) => {
        if (!r.ok) throw new Error('map')
        return r.text()
      }),
    ])
      .then(([pts, svg]) => {
        if (cancelled) return
        setPoints(pts)
        setRegions(parseMapPaths(svg))
      })
      .catch(() => {
        if (!cancelled) setError('Nepavyko užkrauti žemėlapio duomenų.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return {points, regions, error}
}
