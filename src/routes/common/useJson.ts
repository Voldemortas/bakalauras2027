import {useEffect, useState} from 'react'

type Loaded<Data> = {url: string; attempt: number; data: Data | null}

export function useJson<Data>(url: string | undefined) {
  const [loaded, setLoaded] = useState<Loaded<Data> | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    const load = async () => {
      let data: Data | null = null
      try {
        const response = await fetch(url, {signal: controller.signal})
        if (response.ok) data = (await response.json()) as Data
      } catch {
        data = null
      }
      if (!controller.signal.aborted) setLoaded({url, attempt, data})
    }
    void load()
    return () => controller.abort()
  }, [url, attempt])

  const isCurrent = loaded?.url === url && loaded?.attempt === attempt
  const result = isCurrent ? loaded : null
  const retry = () => setAttempt((current) => current + 1)

  return {result, retry}
}
