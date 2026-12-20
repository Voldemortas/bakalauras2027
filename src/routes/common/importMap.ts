export function importMap(): string {
  return `<script type="importmap">
  {
    "imports": {
      "react": "https://esm.sh/react@19.3.1",
      "react/jsx-runtime": "https://esm.sh/react@19.3.1/jsx-runtime",
      "react-dom/client": "https://esm.sh/react-dom@19.3.1/client?external=react"
    }
  }
</script>`
}
