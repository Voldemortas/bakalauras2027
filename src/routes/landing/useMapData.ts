import {useEffect, useState} from 'react'
import type {MapViewRecord} from 'src/routes/map/getMapViewParams.ts'

type MapData = {
  id: string
  attempt: number
  record: MapViewRecord | null
}

export function useMapData(id: string | undefined) {
  const [loaded, setLoaded] = useState<MapData | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    const load = async () => {
      let record: MapViewRecord | null = null
      try {
        const response = await fetch(`/map/${id}/data.json`, {
          signal: controller.signal,
        })
        if (response.ok) record = (await response.json()) as MapViewRecord
      } catch {
        record = null
      }
      if (!controller.signal.aborted) setLoaded({id, attempt, record})
    }
    void load()
    return () => controller.abort()
  }, [id, attempt])

  const isCurrent = loaded?.id === id && loaded?.attempt === attempt
  const data = isCurrent ? loaded : null
  const retry = () => setAttempt((current) => current + 1)

  return {data, retry}
}
