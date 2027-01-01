import {expect, test} from 'bun:test'
import {comboColor} from 'src/routes/group/comboColor.ts'
import {
  comboLegends,
  comboPainted,
  combosOf,
  MAX_COMBOS,
} from 'src/routes/group/groupCombos.ts'
import {UNTRANSFORMED} from 'src/routes/group/untransformed.ts'

const noPhoto = {photoUrl: '', transform: UNTRANSFORMED}

const maps = [
  {
    id: 'map00001',
    name: '**Pirmas**',
    mapCode: 'A-1',
    source: '',
    showNoData: true,
    ...noPhoto,
    legends: [
      {id: 'a', label: 'Vienas', regions: ['r1', 'r2', 'r3']},
      {id: 'b', label: 'Du', regions: ['r3']},
    ],
  },
  {
    id: 'map00002',
    name: '**Antras**',
    mapCode: '',
    source: '',
    showNoData: true,
    ...noPhoto,
    legends: [{id: 'c', label: 'Trys', regions: ['r3', 'r4']}],
  },
]

test('finds the distinct combos of values, the most frequent first', () => {
  expect(combosOf(maps)!).toEqual([
    {id: 'combo-0', color: comboColor(0), values: ['a'], regions: ['r1', 'r2']},
    {id: 'combo-1', color: comboColor(1), values: ['a', 'c'], regions: ['r3']},
    {id: 'combo-2', color: comboColor(2), values: ['b', 'c'], regions: ['r3']},
    {id: 'combo-3', color: comboColor(3), values: ['c'], regions: ['r4']},
  ])
})

test('overlaps the combos of a region having several values of a map', () => {
  expect(comboPainted(combosOf(maps)!).r3).toEqual(['combo-1', 'combo-2'])
})

test('labels a combo with its values and, for several maps, their map', () => {
  expect(comboLegends(maps, combosOf(maps)!)[1]).toEqual({
    id: 'combo-1',
    color: comboColor(1),
    label: 'Vienas (A-1) + Trys (Antras)',
  })
  expect(comboLegends([maps[0]!], combosOf([maps[0]!])!)[1]!.label).toBe('Du')
})

test('marks a map without a value by the empty set', () => {
  expect(comboLegends(maps, combosOf(maps)!).map(({label}) => label)).toEqual([
    'Vienas (A-1) + ∅ (Antras)',
    'Vienas (A-1) + Trys (Antras)',
    'Du (A-1) + Trys (Antras)',
    '∅ (A-1) + Trys (Antras)',
  ])
})

test('never repeats a color', () => {
  const colors = Array.from({length: 200}, (_, index) => comboColor(index))

  expect(new Set(colors).size).toBe(200)
  for (const color of colors) expect(color).toMatch(/^#[0-9a-f]{6}$/)
})

const valued = (id: string, count: number, regions: string[]) => ({
  id,
  name: id,
  mapCode: '',
  source: '',
  showNoData: true,
  ...noPhoto,
  legends: Array.from({length: count}, (_, index) => ({
    id: `${id}-${index}`,
    label: '',
    regions,
  })),
})

test('gives up when a region would have too many combos', () => {
  const half = MAX_COMBOS / 2

  expect(
    combosOf([valued('a', half, ['r1']), valued('b', 2, ['r1'])])
  ).toHaveLength(MAX_COMBOS)
  expect(
    combosOf([valued('a', half, ['r1']), valued('b', 3, ['r1'])])
  ).toBeNull()
})

test('gives up when all regions together have too many combos', () => {
  const regions = Array.from({length: MAX_COMBOS + 1}, (_, index) => ({
    id: `v${index}`,
    label: '',
    regions: [`r${index}`],
  }))

  expect(combosOf([{...valued('a', 0, []), legends: regions}])).toBeNull()
})
