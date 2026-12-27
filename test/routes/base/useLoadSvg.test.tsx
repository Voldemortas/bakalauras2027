import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from 'bun:test'
import {act} from 'react'
import {createRoot, type Root} from 'react-dom/client'
import {useLoadSvg} from 'src/routes/base/useLoadSvg.ts'

const URL_A = 'https://example.com/a.svg'
const URL_B = 'https://example.com/b.svg'
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 20"/>`

let container: HTMLDivElement
let root: Root
let loaded: ReturnType<typeof useLoadSvg>
let signals: AbortSignal[]
let respond: () => Promise<Response>

function Probe({url}: {url: string}) {
  loaded = useLoadSvg(url)
  return null
}

const render = (url: string) =>
  act(async () => root.render(<Probe url={url} />))

beforeEach(() => {
  signals = []
  respond = async () => new Response(SVG)
  spyOn(globalThis, 'fetch').mockImplementation((async (
    _: string,
    init: RequestInit
  ) => {
    signals.push(init.signal!)
    return respond()
  }) as unknown as typeof fetch)
  container = document.createElement('div')
  root = createRoot(container)
})

afterEach(async () => {
  await act(async () => root.unmount())
  mock.restore()
})

describe('useLoadSvg', () => {
  test('fetches and parses the svg', async () => {
    await render(URL_A)

    expect(loaded).toMatchObject({url: URL_A, failed: false})
    expect(loaded?.svg?.viewBox).toEqual({x: 0, y: 0, width: 10, height: 20})
  })

  test.each([
    async () => new Response('', {status: 404}),
    async () => {
      throw new TypeError('offline')
    },
  ])('says when fetching fails', async (fail) => {
    respond = fail
    await render(URL_A)

    expect(loaded).toEqual({url: URL_A, svg: null, failed: true})
  })

  test('has no svg when the response is not one', async () => {
    respond = async () => new Response('<html></html>')
    await render(URL_A)

    expect(loaded).toEqual({url: URL_A, svg: null, failed: false})
  })

  test('does not fetch what is not an svg url', async () => {
    await render('nonsense')

    expect(signals).toEqual([])
    expect(loaded).toBeNull()
  })

  test('aborts and ignores the previous url', async () => {
    const pending: ((response: Response) => void)[] = []
    respond = () => new Promise((resolve) => pending.push(resolve))
    await render(URL_A)
    await render(URL_B)

    expect(signals.map((signal) => signal.aborted)).toEqual([true, false])

    await act(async () => pending[0]!(new Response(SVG)))

    expect(loaded).toBeNull()
  })
})
