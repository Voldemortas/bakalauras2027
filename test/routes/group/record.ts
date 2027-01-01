import type {GroupRecord} from 'src/routes/group/getGroupParams.ts'

export const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M20 20h10v10z"/>
  <path id="r_3" d="M40 40h10v10z"/>
</svg>`

export const record: GroupRecord = {
  base: {
    id: 'base0001',
    name: 'Lietuva',
    svgUrl: 'https://example.com/a.svg',
    legendArea: null,
    regions: [
      {id: 'reg00001', code: '1', name: 'Nida'},
      {id: 'reg00002', code: '2', name: 'Juodkrantė'},
      {id: 'reg00003', code: '3', name: 'Preila'},
    ],
  },
  maps: [
    {
      id: 'map00001',
      name: 'Balsiai',
      mapCode: 'A-1',
      source: 'Atlasas',
      showNoData: true,
      photoUrl: '',
      transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
      legends: [{id: 'a', label: 'Vienas', regions: ['reg00001', 'reg00002']}],
    },
    {
      id: 'map00002',
      name: 'Priebalsiai',
      mapCode: '',
      source: '',
      showNoData: true,
      photoUrl: '',
      transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
      legends: [{id: 'b', label: 'Du', regions: ['reg00002', 'reg00003']}],
    },
  ],
  combos: [
    {id: 'combo-0', color: '#111111', values: ['a'], regions: ['reg00001']},
    {
      id: 'combo-1',
      color: '#222222',
      values: ['a', 'b'],
      regions: ['reg00002'],
    },
    {id: 'combo-2', color: '#333333', values: ['b'], regions: ['reg00003']},
  ],
}

export const withPhotos = (...urls: string[]) =>
  record.maps.map((map, index) => ({
    ...map,
    photoUrl: urls[index]!,
    transform: {...map.transform, xOffset: index + 5},
  }))
