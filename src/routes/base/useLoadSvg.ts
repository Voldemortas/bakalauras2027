import {useEffect, useState} from 'react'
import {isSvgUrl, parseSvg, type ParsedSvg} from './parseBaseSvg.ts'

export type LoadedSvg = {url: string; svg: ParsedSvg | null; failed: boolean}

export function useLoadSvg(url: string): LoadedSvg | null {
  const [loaded, setLoaded] = useState<LoadedSvg | null>(null)

  useEffect(() => {
    if (!isSvgUrl(url)) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const response = await fetch(url, {signal: controller.signal})
        if (!response.ok) throw new Error(response.statusText)
        const svg = parseSvg(await response.text())
        if (!controller.signal.aborted) {
          setLoaded({url, svg, failed: false})
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoaded({url, svg: null, failed: true})
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [url])

  return loaded
}
