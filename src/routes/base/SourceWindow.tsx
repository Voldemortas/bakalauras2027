import {useZoom} from 'src/routes/common/useZoom.ts'
import {Workspace} from 'src/routes/common/Workspace.tsx'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {useBaseUpload, type SvgStatus} from './useBaseUpload.tsx'
import {zoomedSize} from './zoomedSize.ts'

const SVG_ERRORS: Partial<Record<SvgStatus, string>> = {
  'invalid-url': 'Neteisinga nuoroda.',
  failed:
    'Nepavyko atsisiųsti SVG. Patikrink nuorodą ir ar serveris leidžia CORS.',
  'invalid-svg': 'Faile nėra taisyklingo SVG.',
}

export function SourceWindow() {
  const {
    svgUrl,
    setSvgUrl,
    name,
    setName,
    pattern,
    setPattern,
    svgStatus,
    isPatternInvalid,
    regions,
    viewBox,
    isPreviewBroken,
    setPreviewBroken,
  } = useBaseUpload()

  const {viewportRef, ...zoomControls} = useZoom()
  const url = svgUrl.trim()
  const hasPreview = !['empty', 'typing', 'invalid-url'].includes(svgStatus)
  const svgError = SVG_ERRORS[svgStatus]
  const hasNoMatches =
    svgStatus === 'ready' &&
    pattern !== '' &&
    !isPatternInvalid &&
    regions.length === 0

  return (
    <Workspace
      label="Šaltinis"
      title="Šaltinis"
      controls={hasPreview ? <ZoomControls {...zoomControls} /> : null}
      canvasRef={viewportRef}
      rail={
        <>
          <details className="workspace__details base-source__hint" open>
            <summary className="workspace__summary">Pagalba</summary>
            <p className="base-source__hint-text">
              Kiekvienas regionas SVG faile turi būti <code>path</code>{' '}
              elementas, kurio <code>id</code> turi regiono kodą, pavyzdžiui:
            </p>
            <code className="base-source__example">
              {'<path id="region-12" data-name="Kaunas" />'}
            </code>
            <ul className="base-source__rules">
              <li>
                kodą iš <code>id</code> ištraukia pirmoji šablono grupė;
              </li>
              <li>
                pavadinimas imamas iš <code>data-name</code>, o jei jo nėra –
                naudojamas kodas;
              </li>
              <li>keli to paties kodo elementai sudaro vieną regioną.</li>
            </ul>
          </details>

          <label className="workspace__label">
            SVG nuoroda
            <input
              className="input"
              type="url"
              value={svgUrl}
              onChange={(e) => setSvgUrl(e.target.value)}
              placeholder="https://..."
            />
          </label>
          {svgError ? (
            <p className="base-source__error" role="alert">
              {svgError}
            </p>
          ) : null}

          {svgStatus === 'ready' && !viewBox ? (
            <p className="base-source__error" role="alert">
              SVG neturi viewBox (arba width ir height pikseliais), todėl jo
              kalibruoti negalima.
            </p>
          ) : null}

          {isPreviewBroken ? (
            <p className="base-source__error" role="alert">
              Naršyklė negali parodyti šio SVG. Patikrink, ar serveris jį
              pateikia kaip image/svg+xml.
            </p>
          ) : null}

          <label className="workspace__label">
            Pavadinimas
            <input
              className="input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="workspace__label">
            <span>
              Regionų šablonas (
              <a href="https://regexone.com/" target="_blank" rel="noreferrer">
                regex
              </a>
              )
            </span>
            <input
              className="input"
              type="text"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              placeholder="/region-(\d+\w*)/"
              spellCheck={false}
            />
          </label>
          {isPatternInvalid ? (
            <p className="base-source__error" role="alert">
              Neteisingas regex.
            </p>
          ) : null}
          {hasNoMatches ? (
            <p className="base-source__error" role="alert">
              Šablonas neatitiko nė vieno regiono. Pirmoji grupė turi būti
              regiono kodas.
            </p>
          ) : null}

          <p className="base-source__status" role="status">
            {svgStatus === 'loading' ? 'Siunčiama…' : null}
            {regions.length ? `Rasta regionų: ${regions.length}` : null}
          </p>
        </>
      }
    >
      {hasPreview ? (
        <img
          className="base-source__preview"
          key={url}
          src={url}
          style={zoomedSize(zoomControls.zoom)}
          alt="SVG peržiūra"
          onError={() => setPreviewBroken(true)}
          onLoad={() => setPreviewBroken(false)}
        />
      ) : null}
    </Workspace>
  )
}
