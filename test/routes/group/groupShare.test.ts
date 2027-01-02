import {expect, test} from 'bun:test'
import {comboShare, similarityShare} from 'src/routes/group/groupShare.ts'
import {MAX_SCORE} from 'src/routes/group/regionScores.ts'
import {record} from './record.ts'

const ids = ['map00001', 'map00002']

test('links the combos to the picked point, but embeds them all', () => {
  expect(comboShare(ids, 'reg00002')).toEqual({
    path: '/overlay/map00001,map00002',
    linkPath: '/overlay/map00001,map00002/reg00002',
  })
})

test('shares the similarity of a known point', () => {
  expect(similarityShare(ids, 'reg00002', record)).toEqual({
    path: '/similarity/map00001,map00002/reg00002',
  })
})

test.each([
  ['no point', null, record],
  ['an unknown point', 'unknown1', record],
  ['nothing loaded', 'reg00002', undefined],
  [
    'a sum above the maximum',
    'reg00001',
    {
      ...record,
      maps: Array.from({length: MAX_SCORE + 1}, () => record.maps[0]!),
    },
  ],
])('shares only the data with %s', (_, region, group) => {
  expect(similarityShare(ids, region, group)).toEqual({
    path: '/similarity/map00001,map00002',
    isDataOnly: true,
  })
})
