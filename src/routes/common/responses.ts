const contentTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  svg: 'image/svg+xml; charset=utf-8',
} as const

export function fileResponse(path: string, contentType: string) {
  return new Response(Bun.file(path), {
    headers: {'Content-Type': contentType},
  })
}

export function htmlResponse(body: string, status = 200) {
  return new Response(body, {
    status,
    headers: {'Content-Type': contentTypes.html},
  })
}

export function cssResponse(path: string) {
  return fileResponse(path, contentTypes.css)
}

export function jsResponse(path: string) {
  return fileResponse(path, contentTypes.js)
}

export function svgResponse(path: string) {
  return fileResponse(path, contentTypes.svg)
}
