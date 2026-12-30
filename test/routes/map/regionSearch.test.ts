import {describe, expect, test} from 'bun:test'
import {
  searchRegions,
  searchTerms,
  sortRegions,
} from 'src/routes/map/regionSearch.ts'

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

  const numbered = ['r_2', 'r_20', 'r_12', 'r_2a', 'r_007', 'r_1.5'].map(
    (code) => ({id: code, code, name: 'Nida'})
  )

  test.each([
    ['2', ['r_2', 'r_2a']],
    ['_2', ['r_2', 'r_2a']],
    ['r_2', ['r_2', 'r_2a']],
    ['20', ['r_20']],
    ['7', ['r_007']],
    ['1.5', ['r_1.5']],
    ['1.', ['r_1.5']],
    ['r_', numbered.map(({code}) => code)],
  ])('matches the numbers in %p only as a whole', (query, expected) => {
    expect(ids(searchRegions(numbered, query))).toEqual(expected)
  })

  test('matches decomposed letters', () => {
    expect(ids(searchRegions(regions, 'varė'.normalize('NFD')))).toEqual(['b'])
  })
})

describe('searchTerms', () => {
  test('joins the matches of every term, once each and in region order', () => {
    const {found, missing} = searchTerms(sortRegions(regions), 'žiež; var;10')

    expect(ids(found)).toEqual(['a', 'b', 'c'])
    expect(missing).toEqual([])
  })

  test('reports terms without matches and skips empty ones', () => {
    const {found, missing} = searchTerms(regions, ' ;nėra; 2 ;; v.r;')

    expect(ids(found)).toEqual(['a'])
    expect(missing).toEqual(['nėra', 'v.r'])
  })

  test.each(['2,10', '2, 10', '2;,10,', ' 2 ,; 10 ;'])(
    'separates terms of %p by commas or semicolons',
    (query) => {
      const {found, missing} = searchTerms(sortRegions(regions), query)

      expect(ids(found)).toEqual(['a', 'c'])
      expect(missing).toEqual([])
    }
  )

  test('has no terms in a blank query', () => {
    expect(searchTerms(regions, ' ; ')).toEqual({found: [], missing: []})
  })
})
