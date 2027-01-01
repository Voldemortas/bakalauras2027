import {describe, expect, test} from 'bun:test'
import {mapProblems, parseMapPayload} from 'src/routes/map/mapDraft.ts'
import {map} from './map.ts'

describe('parseMapPayload', () => {
  test('accepts a complete map, with or without a legend area', () => {
    expect(parseMapPayload(map)).toEqual(map)
    expect(parseMapPayload({...map, legendArea: null})?.legendArea).toBeNull()
  })

  test('trims texts and drops repeated regions', () => {
    const parsed = parseMapPayload({
      ...map,
      name: ' x ',
      legends: [{label: ' a ', color: '#000000', regions: ['r', 'r']}],
    })

    expect(parsed?.name).toBe('x')
    expect(parsed?.legends).toEqual([
      {label: 'a', color: '#000000', regions: ['r']},
    ])
  })

  test('trims the code, source and tags, dropping blank and repeated tags', () => {
    expect(
      parseMapPayload({
        ...map,
        mapCode: ' K-1 ',
        source: ' Atlasas ',
        tags: [' b ', 'a', '\t\n', '', 'b'],
      })
    ).toMatchObject({mapCode: 'K-1', source: 'Atlasas', tags: ['b', 'a']})
  })

  test('drops tags that differ only in case, keeping the first', () => {
    expect(
      parseMapPayload({...map, tags: ['Šiauliai', 'šiauliai', 'ŠIAULIAI']})
    ).toMatchObject({tags: ['Šiauliai']})
  })

  test.each([
    null,
    'text',
    {...map, name: 1},
    {...map, isPublished: 'yes'},
    {...map, showNoData: 1},
    {...map, showNoData: undefined},
    {...map, mapCode: null},
    {...map, source: 1},
    {...map, tags: 'a'},
    {...map, tags: [1]},
    {...map, transform: null},
    {...map, transform: {...map.transform, scaleX: 0}},
    {...map, transform: {...map.transform, rotation: '1'}},
    {...map, alignmentPoints: [{label: 'A', base: {x: 1, y: 2}}]},
    {...map, legendArea: [{x: 1, y: 1}]},
    {...map, legends: [{label: 'a', color: 'red', regions: []}]},
    {...map, legends: [{label: 'a', color: '#000000', regions: [1]}]},
  ])('rejects malformed data %#', (value) => {
    expect(parseMapPayload(value)).toBeNull()
  })
})

describe('mapProblems', () => {
  test('finds nothing wrong with a complete map', () => {
    expect(mapProblems(map)).toEqual([])
  })

  test('names everything that is missing', () => {
    expect(
      mapProblems({...map, name: ' ', baseId: '', photoUrl: 'x', legends: []})
    ).toEqual([
      'Įrašyk pavadinimą.',
      'Pasirink pagrindą.',
      'Neteisinga žemėlapio paveikslo nuoroda.',
      'Pridėk bent vieną legendos reikšmę.',
    ])
  })

  test('rejects blank and repeated legend labels', () => {
    const legend = {color: '#000000', regions: []}
    expect(
      mapProblems({
        ...map,
        legends: [
          {...legend, label: 'a'},
          {...legend, label: 'a '},
          {...legend, label: ''},
        ],
      })
    ).toEqual([
      'Yra legendos reikšmių be pavadinimo.',
      'Legendos reikšmės turi būti unikalios.',
    ])
  })
})
