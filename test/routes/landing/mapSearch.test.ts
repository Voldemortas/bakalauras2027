import {expect, test} from 'bun:test'
import type {BrowsedMap} from 'src/routes/landing/getLandingParams.ts'
import {searchMaps} from 'src/routes/landing/mapSearch.ts'

const browsed = (map: Partial<BrowsedMap>): BrowsedMap => ({
  id: 'map00001',
  name: '',
  mapCode: '',
  tags: [],
  legends: [],
  baseId: 'base0001',
  baseName: 'Lietuva',
  regionCount: 0,
  paintedCount: 0,
  author: null,
  editedAt: 0,
  isPublished: true,
  isDefault: false,
  ...map,
})

const maps = [
  browsed({
    id: 'a',
    name: '**Dvi**balsiai',
    mapCode: 'LKA-I-014',
    tags: ['Fonetika'],
    legends: ['Išlaikomas //ie//'],
  }),
  browsed({id: 'b', name: 'Priebalsiai', baseId: 'base0002'}),
]

const found = (query: string, baseId = '') =>
  searchMaps(maps, query, baseId).map(({id}) => id)

test('finds everything with an empty query', () => {
  expect(found('  ')).toEqual(['a', 'b'])
})

test('finds by name, code, tag and legend, ignoring case', () => {
  for (const query of ['DVIBALS', 'lka-i-014', 'fonet', 'išlaikomas IE']) {
    expect(found(query)).toEqual(['a'])
  }
})

test('matches letters typed as combining characters', () => {
  expect(found('išlaikomas'.normalize('NFD'))).toEqual(['a'])
})

test('does not match across separate fields', () => {
  expect(found('014 fonetika')).toEqual([])
})

test('narrows to the chosen base', () => {
  expect(found('balsiai', 'base0002')).toEqual(['b'])
})
