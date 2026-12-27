export const MAIN_CSS = 'src/styles/main.css'

export function cssHref(path: string): string {
  return path.replace(/^src(\/routes)?/, '')
}
