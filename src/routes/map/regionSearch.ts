import {searchKey} from 'src/routes/common/searchKey.ts'
import type {MapRegion} from './mapDraft.ts'

export function sortRegions(regions: MapRegion[]): MapRegion[] {
  return [...regions].sort((a, b) =>
    a.code.localeCompare(b.code, 'lt', {numeric: true})
  )
}

function wholeNumberPattern(text: string): RegExp {
  const literal = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const start = /^\d/.test(text) ? '(?<!\\d)0*' : ''
  const end = /\d$/.test(text) ? '(?!\\d)' : ''
  return new RegExp(`${start}${literal}${end}`, 'u')
}

export function searchRegions(
  regions: MapRegion[],
  query: string
): MapRegion[] {
  const wanted = searchKey(query.trim())
  if (!wanted) return []
  const pattern = wholeNumberPattern(wanted)
  return regions.filter(({code, name}) =>
    [code, name].some((field) => pattern.test(searchKey(field)))
  )
}

export function searchTerms(regions: MapRegion[], query: string) {
  const terms = query
    .split(/[,;]/)
    .map((term) => term.trim())
    .filter(Boolean)
  const matches = terms.map((term) => searchRegions(regions, term))
  const matched = new Set(matches.flat())
  return {
    found: regions.filter((region) => matched.has(region)),
    missing: terms.filter((_, index) => !matches[index]!.length),
  }
}
