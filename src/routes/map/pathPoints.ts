import type {Point} from 'src/routes/base/calibration.ts'

type Matrix = [number, number, number, number, number, number]

const CURVE_STEPS = 8
const NUMBER = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/y
const SEPARATOR = /[\s,]*/y
const PARAMETERS: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
}

function commandsOf(d: string) {
  const commands: {name: string; values: number[]}[] = []
  let index = 0
  let name = ''
  const read = (pattern: RegExp) => {
    pattern.lastIndex = index
    const found = pattern.exec(d)?.[0]
    if (found !== undefined) index = pattern.lastIndex
    return found
  }
  const readFlag = () => {
    const flag = d[index]
    if (flag !== '0' && flag !== '1') return
    index++
    return flag
  }

  while (index < d.length) {
    read(SEPARATOR)
    const letter = d[index]
    if (letter && /[a-z]/i.test(letter)) {
      name = letter
      index++
    }
    const count = PARAMETERS[name.toUpperCase()]
    if (count === undefined) break
    const values: number[] = []
    while (values.length < count) {
      read(SEPARATOR)
      const isFlag =
        name.toUpperCase() === 'A' &&
        (values.length === 3 || values.length === 4)
      const value = isFlag ? readFlag() : read(NUMBER)
      if (value === undefined) return commands
      values.push(Number(value))
    }
    commands.push({name, values})
    if (name === 'M') name = 'L'
    else if (name === 'm') name = 'l'
    else if (!count) name = ''
  }
  return commands
}

function bezier(points: Point[], t: number): Point {
  let level = points
  while (level.length > 1) {
    level = level.slice(1).map((point, i) => ({
      x: level[i]!.x + (point.x - level[i]!.x) * t,
      y: level[i]!.y + (point.y - level[i]!.y) * t,
    }))
  }
  return level[0]!
}

function arcPoints(from: Point, values: number[], to: Point): Point[] {
  const [radiusX, radiusY, degrees, isLarge, isSweep] = values
  let rx = Math.abs(radiusX!)
  let ry = Math.abs(radiusY!)
  if (!rx || !ry || (from.x === to.x && from.y === to.y)) return [to]
  const angle = (degrees! * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = (from.x - to.x) / 2
  const dy = (from.y - to.y) / 2
  const x = cos * dx + sin * dy
  const y = cos * dy - sin * dx
  const grow = Math.max(1, Math.hypot(x / rx, y / ry))
  rx *= grow
  ry *= grow
  const divisor = (rx * y) ** 2 + (ry * x) ** 2
  const factor =
    (isLarge === isSweep ? -1 : 1) *
    Math.sqrt(Math.max(0, ((rx * ry) ** 2 - divisor) / divisor))
  const cx = (factor * rx * y) / ry
  const cy = (-factor * ry * x) / rx
  const start = Math.atan2((y - cy) / ry, (x - cx) / rx)
  const end = Math.atan2((-y - cy) / ry, (-x - cx) / rx)
  let sweep = end - start
  if (isSweep && sweep < 0) sweep += 2 * Math.PI
  if (!isSweep && sweep > 0) sweep -= 2 * Math.PI
  const steps = Math.ceil(Math.abs(sweep) / (Math.PI / 16))
  return Array.from({length: steps}, (_, i) => {
    const at = start + (sweep * (i + 1)) / steps
    const px = cx + rx * Math.cos(at)
    const py = cy + ry * Math.sin(at)
    return {
      x: cos * px - sin * py + (from.x + to.x) / 2,
      y: sin * px + cos * py + (from.y + to.y) / 2,
    }
  })
}

function matrixOf(name: string, values: number[]): Matrix {
  const [a = 0, b, c, d, e, f] = values
  const radians = (a * Math.PI) / 180
  switch (name) {
    case 'matrix':
      return [a, b!, c!, d!, e!, f!]
    case 'translate':
      return [1, 0, 0, 1, a, b ?? 0]
    case 'scale':
      return [a, 0, 0, b ?? a, 0, 0]
    case 'skewX':
      return [1, 0, Math.tan(radians), 1, 0, 0]
    case 'skewY':
      return [1, Math.tan(radians), 0, 1, 0, 0]
    default: {
      const cos = Math.cos(radians)
      const sin = Math.sin(radians)
      const x = b ?? 0
      const y = c ?? 0
      return [cos, sin, -sin, cos, x - cos * x + sin * y, y - sin * x - cos * y]
    }
  }
}

function transformer(transform: string): (point: Point) => Point {
  const matrices = Array.from(
    transform.matchAll(
      /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g
    ),
    ([, name, list]) =>
      matrixOf(
        name!,
        list!
          .trim()
          .split(/[\s,]+/)
          .map(Number)
      )
  ).reverse()
  return (point) =>
    matrices.reduce(
      ({x, y}, [a, b, c, d, e, f]) => ({
        x: a * x + c * y + e,
        y: b * x + d * y + f,
      }),
      point
    )
}

export function pathPoints(d: string, transform = ''): Point[][] {
  const lines: Point[][] = []
  let line: Point[] = []
  let current = {x: 0, y: 0}
  let start = current
  let cubicControl: Point | undefined
  let quadraticControl: Point | undefined

  const lineTo = (...points: Point[]) => {
    if (!line.length) line.push(current)
    line.push(...points)
    current = points.at(-1)!
  }
  const finish = () => {
    if (line.length > 1) lines.push(line)
    line = []
  }

  for (const {name, values} of commandsOf(d)) {
    const command = name.toUpperCase()
    const origin = name === command ? {x: 0, y: 0} : current
    const at = (i: number) => ({
      x: origin.x + values[i]!,
      y: origin.y + values[i + 1]!,
    })
    const reflect = (control: Point | undefined) =>
      control
        ? {x: 2 * current.x - control.x, y: 2 * current.y - control.y}
        : current
    const curve = (...points: Point[]) =>
      lineTo(
        ...Array.from({length: CURVE_STEPS}, (_, i) =>
          bezier(points, (i + 1) / CURVE_STEPS)
        )
      )
    let nextCubic: Point | undefined
    let nextQuadratic: Point | undefined

    if (command === 'M') {
      finish()
      current = start = at(0)
    } else if (command === 'L') {
      lineTo(at(0))
    } else if (command === 'H') {
      lineTo({x: origin.x + values[0]!, y: current.y})
    } else if (command === 'V') {
      lineTo({x: current.x, y: origin.y + values[0]!})
    } else if (command === 'C') {
      nextCubic = at(2)
      curve(current, at(0), nextCubic, at(4))
    } else if (command === 'S') {
      nextCubic = at(0)
      curve(current, reflect(cubicControl), nextCubic, at(2))
    } else if (command === 'Q') {
      nextQuadratic = at(0)
      curve(current, nextQuadratic, at(2))
    } else if (command === 'T') {
      nextQuadratic = reflect(quadraticControl)
      curve(current, nextQuadratic, at(0))
    } else if (command === 'A') {
      lineTo(...arcPoints(current, values, at(5)))
    } else {
      lineTo(start)
      finish()
    }
    cubicControl = nextCubic
    quadraticControl = nextQuadratic
  }
  finish()

  const transformed = transformer(transform)
  return lines.map((points) => points.map(transformed))
}
