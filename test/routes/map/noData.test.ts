import {expect, test} from 'bun:test'
import {NO_DATA, withNoData} from 'src/routes/map/noData.ts'

const legends = [{id: 'a', label: 'Vienas', color: '#ff0000'}]
const regions = [{id: 'r1'}, {id: 'r2'}, {id: 'r3'}]

test('marks the unpainted regions and adds the row last', () => {
  expect(
    withNoData({isShown: true, painted: {r1: ['a']}, legends, regions})
  ).toEqual({
    painted: {r1: ['a'], r2: [NO_DATA.id], r3: [NO_DATA.id]},
    legends: [...legends, NO_DATA],
    emptyCount: 2,
  })
})

test('treats a region with an empty list of values as unpainted', () => {
  const painted = {r1: ['a'], r2: [], r3: ['a']}

  expect(withNoData({isShown: true, painted, legends, regions})).toMatchObject({
    painted: {r2: [NO_DATA.id]},
    emptyCount: 1,
  })
})

test.each([
  ['it is turned off', false, {r1: ['a']}],
  ['every region is painted', true, {r1: ['a'], r2: ['a'], r3: ['a']}],
])('changes nothing when %s', (_, isShown, painted) => {
  expect(withNoData({isShown, painted, legends, regions})).toEqual({
    painted,
    legends,
    emptyCount: 0,
  })
})

test('does not change the given painting and legends', () => {
  const painted = {r1: ['a']}
  const given = [...legends]

  withNoData({isShown: true, painted, legends: given, regions})

  expect(painted).toEqual({r1: ['a']})
  expect(given).toEqual(legends)
})
