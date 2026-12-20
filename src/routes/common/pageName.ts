export function pageName(component: string): string {
  const file = component.split('/').at(-1) ?? component
  return file.replace(/\.tsx?$/, '').toLowerCase()
}
