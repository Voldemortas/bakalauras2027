const COLORS = [
  '#a51d2d',
  '#1a5fb4',
  '#26a269',
  '#e5a50a',
  '#613583',
  '#c64600',
  '#63452c',
  '#f66151',
  '#99c1f1',
  '#8ff0a4',
  '#f9f06b',
  '#dc8add',
  '#ffbe6f',
  '#cdab8f',
  '#0e7c7b',
  '#1b1f5e',
  '#7a7a00',
  '#ff2d95',
  '#00b7ff',
  '#5e5c64',
]

const GOLDEN_ANGLE = 137.508
const LIGHTNESS = [0.35, 0.5, 0.65]
const SATURATION = 0.7

function hslToHex(hue: number, saturation: number, lightness: number) {
  const amplitude = saturation * Math.min(lightness, 1 - lightness)
  const channel = (offset: number) => {
    const k = (offset + hue / 30) % 12
    const value =
      lightness - amplitude * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

export function comboColor(index: number): string {
  return (
    COLORS[index] ??
    hslToHex(
      (index * GOLDEN_ANGLE) % 360,
      SATURATION,
      LIGHTNESS[index % LIGHTNESS.length]!
    )
  )
}
