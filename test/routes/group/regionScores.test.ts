import {expect, test} from 'bun:test'
import getCividisValue from 'src/routes/group/cividis.ts'
import {
  regionScores,
  scoreKeys,
  scoreValues,
} from 'src/routes/group/regionScores.ts'
import {record} from './record.ts'

const REGIONS = ['reg00001', 'reg00002', 'reg00003']

test('counts the maps giving a region a value of the main region', () => {
  expect(regionScores(record.maps, REGIONS, 'reg00002')).toEqual({
    reg00001: 1,
    reg00002: 2,
    reg00003: 1,
  })
  expect(regionScores(record.maps, REGIONS, 'reg00001')).toEqual({
    reg00001: 1,
    reg00002: 1,
    reg00003: 0,
  })
})

test('counts a map once when any of several values is shared', () => {
  const legends = [
    {id: 'a', label: 'A', regions: ['reg00001', 'reg00002']},
    {id: 'b', label: 'B', regions: ['reg00001', 'reg00002', 'reg00003']},
  ]

  expect(
    regionScores([{...record.maps[0]!, legends}], REGIONS, 'reg00001')
  ).toEqual({reg00001: 1, reg00002: 1, reg00003: 1})
})

test('has a color for every score and a short legend of them', () => {
  expect(scoreValues(2)).toEqual([
    {id: 'score-0', label: '0 / 2', color: '#00204d'},
    {id: 'score-1', label: '1 / 2', color: getCividisValue(0.5)!},
    {id: 'score-2', label: '2 / 2', color: '#ffea46'},
  ])
  expect(scoreKeys(2)).toEqual(scoreValues(2).reverse())
  expect(scoreKeys(0)).toEqual([
    {id: 'score-0', label: '0 / 0', color: '#00204d'},
  ])
  expect(scoreKeys(300).map(({label}) => label)).toEqual(
    [300, 250, 200, 150, 100, 50, 0].map((score) => `${score} / 300`)
  )
})

test('matches a main region without any value with the other empty ones', () => {
  const regions = [...REGIONS, 'reg00004', 'reg00005']

  expect(regionScores(record.maps, regions, 'reg00004')).toEqual({
    reg00001: 1,
    reg00002: 0,
    reg00003: 1,
    reg00004: 2,
    reg00005: 2,
  })
})
