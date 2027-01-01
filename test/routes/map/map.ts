export const map = {
  name: 'Tarmės',
  baseId: 'base0001',
  photoUrl: 'https://example.com/photo.png',
  isPublished: true,
  showNoData: true,
  mapCode: '',
  source: '',
  tags: [] as string[],
  transform: {xOffset: 1, yOffset: 2, scaleX: 1, scaleY: 1, rotation: 0},
  alignmentPoints: [{label: 'A', base: {x: 1, y: 2}, overlay: {x: 3, y: 4}}],
  legendArea: [
    {x: 10, y: 10},
    {x: 20, y: 30},
  ],
  legends: [
    {label: 'Vienas', color: '#ff0000', regions: ['reg00001', 'reg00002']},
    {label: 'Du', color: '#00ff00', regions: ['reg00002']},
  ],
}
