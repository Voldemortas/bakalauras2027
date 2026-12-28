export function exportSvg(element: SVGSVGElement) {
  const copy = element.cloneNode(true) as SVGSVGElement
  copy.removeAttribute('style')
  const svg = new XMLSerializer().serializeToString(copy)
  const url = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}))
  window.open(url, '_blank')
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
