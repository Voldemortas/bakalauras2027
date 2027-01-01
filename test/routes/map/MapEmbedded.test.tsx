import {afterEach, beforeEach, expect, mock, spyOn, test} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import type {MapViewRecord} from 'src/routes/map/getMapViewParams.ts'
import MapEmbedded from 'src/routes/map/MapEmbedded.tsx'

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <path id="r_1" d="M0 0h10v10z"/><path id="r_2" d="M20 20h10v10z"/>
</svg>`

const record: MapViewRecord = {
  id: 'map00001',
  map: {
    name: '**Tarmės** a^^2^^',
    mapCode: 'LKA-I-014',
    source: 'Atlasas',
    tags: ['Fonetika'],
    photoUrl: 'https://example.com/p.png',
    showNoData: true,
    transform: {xOffset: 0, yOffset: 0, scaleX: 1, scaleY: 1, rotation: 0},
    legends: [
      {
        id: 'leg00001',
        label: 'Vienas',
        color: '#ff0000',
        regions: ['reg00001'],
      },
    ],
  },
  base: {
    svgUrl: 'https://example.com/a.svg',
    regions: [
      {id: 'reg00001', code: '1', name: 'Nida'},
      {id: 'reg00002', code: '2', name: 'Preila'},
    ],
  },
}

let container: HTMLDivElement
let root: Root

beforeEach(async () => {
  spyOn(globalThis, 'fetch').mockImplementation(
    (async () => new Response(SVG)) as unknown as typeof fetch
  )
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => root.render(<MapEmbedded {...record} />))
  await act(async () => Bun.sleep(5))
})

afterEach(async () => {
  await act(async () => root.unmount())
  container.remove()
  mock.restore()
})

test('titles the legend with the name of the map', () => {
  const heading = container.querySelector('.map-viewer__panel h2')!

  expect(heading.textContent).toBe('Tarmės a2')
  expect(heading.querySelector('strong')?.textContent).toBe('Tarmės')
  expect(container.textContent).not.toContain('Žemėlapio legenda')
})

test('has only the map card', () => {
  expect(container.querySelector('.map-viewer__card')).not.toBeNull()
  expect(container.querySelector('h1')).toBeNull()
  expect(container.querySelector('.map-viewer__breadcrumb')).toBeNull()
  expect(container.querySelector('.map-sources')).toBeNull()
  expect(container.querySelector('.share-buttons')).toBeNull()
  expect(container.querySelector('.map-viewer__facts')).toBeNull()
  expect(container.querySelector('.map-viewer__actions')).toBeNull()
})

test('shows the regions without data', () => {
  const labels = container.querySelectorAll('.map-viewer__legend-label')

  expect(labels[labels.length - 1]?.textContent).toBe('Nėra duomenų')
  expect(container.querySelector('#stripe-no-data')).not.toBeNull()
})

test('shows the values of a clicked region', async () => {
  await act(async () => {
    container
      .querySelector('.map-paint__region')!
      .dispatchEvent(new MouseEvent('click', {bubbles: true}))
  })

  expect(container.querySelector('.map-viewer__point-name')?.textContent).toBe(
    'Nida'
  )
})
