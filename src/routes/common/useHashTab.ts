import {useEffect, useRef} from 'react'

const writeHash = (tab: string) =>
  window.history.replaceState(window.history.state, '', `#${tab}`)

export function useHashTab<Tab extends string>(
  current: Tab,
  available: readonly Tab[],
  onSelect: (tab: Tab) => void
) {
  const openHash = useRef(() => {})
  openHash.current = () => {
    const tab = available.find((id) => `#${id}` === window.location.hash)
    if (!tab) writeHash(current)
    else if (tab !== current) onSelect(tab)
  }

  useEffect(() => {
    const open = () => openHash.current()
    open()
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])

  useEffect(() => {
    writeHash(current)
  }, [current])
}
