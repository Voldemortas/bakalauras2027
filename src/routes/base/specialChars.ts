const PLACEHOLDER = '◌'

export function splitChars(value: string): string[] {
  return value.split(/\s+/).filter(Boolean)
}

export function displayedChar(char: string): string {
  return /^\p{M}/u.test(char) ? PLACEHOLDER + char : char
}

export function insertedChar(char: string): string {
  return char.startsWith(PLACEHOLDER) && char !== PLACEHOLDER
    ? char.slice(PLACEHOLDER.length)
    : char
}
