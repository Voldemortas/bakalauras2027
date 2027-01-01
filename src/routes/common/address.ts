import {useSyncExternalStore} from 'react'

const ADDRESS_CHANGE = 'addresschange'

export function writeAddress(path: string) {
  window.history.replaceState(window.history.state, '', path)
  window.dispatchEvent(new Event(ADDRESS_CHANGE))
}

const subscribe = (onChange: () => void) => {
  window.addEventListener(ADDRESS_CHANGE, onChange)
  return () => window.removeEventListener(ADDRESS_CHANGE, onChange)
}

const readPath = () => window.location.pathname

export const useAddressPath = () =>
  useSyncExternalStore(subscribe, readPath, readPath)
