import {describe, expect, test} from 'bun:test'
import {baseProblems, parseBaseDraft} from 'src/routes/base/baseDraft.ts'
import {draft} from 'test/routes/base/draft.ts'

describe('parseBaseDraft', () => {
  test('accepts a draft and trims its texts', () => {
    expect(
      parseBaseDraft({
        ...draft,
        name: ' Lietuva ',
        svgUrl: ` ${draft.svgUrl} `,
        regions: [{code: ' 1 ', name: ' Nida '}],
        points: [{id: 7, label: ' A ', x: 1, y: 2}],
      })
    ).toEqual({
      ...draft,
      regions: [{code: '1', name: 'Nida'}],
      points: [{label: 'A', x: 1, y: 2}],
    })
  })

  test.each([
    null,
    'text',
    {...draft, name: 1},
    {...draft, svgUrl: null},
    {...draft, isPublished: 'yes'},
    {...draft, regions: {}},
    {...draft, regions: [null]},
    {...draft, regions: [{code: '1'}]},
    {...draft, points: 'none'},
    {...draft, points: [{label: 'A', x: '1', y: 2}]},
    {...draft, points: [{label: 'A', x: 1, y: Infinity}]},
  ])('rejects a wrong shape: %j', (value) => {
    expect(parseBaseDraft(value)).toBeNull()
  })
})

describe('baseProblems', () => {
  test('finds nothing wrong with a complete draft', () => {
    expect(baseProblems(draft)).toEqual([])
  })

  test('says everything that is missing', () => {
    expect(
      baseProblems({...draft, name: ' ', svgUrl: '', regions: [], points: []})
    ).toEqual([
      'Įrašyk pavadinimą.',
      'Neteisinga SVG nuoroda.',
      'Nerasta nė vieno regiono.',
      'Reikia dar taškų: 3.',
    ])
  })

  test('requires non empty and unique region codes and names', () => {
    expect(
      baseProblems({
        ...draft,
        regions: [
          {code: '1', name: ''},
          {code: '1', name: 'Nida'},
          {code: '', name: 'Nida'},
        ],
      })
    ).toEqual([
      'Yra regionų be kodo ar pavadinimo.',
      'Regionų kodai kartojasi.',
    ])
  })
})

describe('legend area and special characters', () => {
  const legendArea = [
    {x: 1, y: 2},
    {x: 3, y: 4},
  ]

  test('keeps the area and separates the characters with single spaces', () => {
    expect(
      parseBaseDraft({
        ...draft,
        legendArea,
        specialCharacters: '  ◌̀ \n æ  ',
      })
    ).toMatchObject({legendArea, specialCharacters: '◌̀ æ'})
  })

  test.each([
    {legendArea: undefined},
    {legendArea: [{x: 1, y: 1}]},
    {
      legendArea: [
        {x: 1, y: 1},
        {x: '2', y: 2},
      ],
    },
    {specialCharacters: ['a']},
  ])('rejects malformed data %#', (patch) => {
    expect(parseBaseDraft({...draft, ...patch})).toBeNull()
  })

  test('rejects an area without width or height', () => {
    expect(
      baseProblems({
        ...draft,
        legendArea: [
          {x: 1, y: 2},
          {x: 1, y: 4},
        ],
      })
    ).toEqual(['Legendos sritis per maža.'])
  })
})
