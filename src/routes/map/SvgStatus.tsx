export function SvgStatus({isLoaded}: {isLoaded: boolean}) {
  if (!isLoaded) return <p className="map-viewer__status">Įkeliama…</p>
  return (
    <p className="error-message" role="alert">
      Nepavyko įkelti SVG.
    </p>
  )
}
