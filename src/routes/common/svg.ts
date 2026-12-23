export function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

export function safeSvgId(value: string) {
  return value.replaceAll(/[^a-zA-Z0-9_-]/g, '_')
}

export function safeSvgColor(value: string) {
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : '#ccc'
}
