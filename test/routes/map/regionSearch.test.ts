import {describe, expect, test} from 'bun:test'
import {searchRegions, sortRegions} from 'src/routes/map/regionSearch.ts'

const regions = [
  {id: 'c', code: '10', name: 'Žiežmariai'},
  {id: 'a', code: '2', name: 'Varniai'},
  {id: 'b', code: '9a', name: 'Varėna'},
]

const ids = (found: typeof regions) => found.map(({id}) => id)

describe('sortRegions', () => {
  test('sorts by code numerically without changing the input', () => {
    expect(ids(sortRegions(regions))).toEqual(['a', 'b', 'c'])
    expect(ids(regions)).toEqual(['c', 'a', 'b'])
  })
})

describe('searchRegions', () => {
  test.each([
    ['var', ['a', 'b']],
    ['  ŽIEŽ ', ['c']],
    ['9', ['b']],
    ['nėra', []],
    ['   ', []],
    ['v.r', []],
  ])('finds %p by part of the code or name', (query, expected) => {
    expect(ids(searchRegions(regions, query))).toEqual(expected)
  })

  test('matches decomposed letters', () => {
    expect(ids(searchRegions(regions, 'varė'.normalize('NFD')))).toEqual(['b'])
  })
})
