import {useRef, useState} from 'react'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {useBaseUpload} from './useBaseUpload.tsx'
import {zoomedSize} from './zoomedSize.ts'

const MAP_HEIGHT_VH = 40

export function ReviewWindow() {
  const {svgUrl, viewBox, regions, shapes, editedNames, setRegionName} =
    useBaseUpload()
  const [hoveredCode, setHoveredCode] = useState('')
  const [selectedCode, setSelectedCode] = useState('')
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const {viewportRef, ...zoomControls} = useZoom()

  const hover = (code: string) => ({
    onMouseEnter: () => setHoveredCode(code),
    onMouseLeave: () => setHoveredCode(''),
  })

  const regionClass = (code: string) => {
    if (code === selectedCode) {
      return 'base-review__region base-review__region--selected'
    }
    if (code === hoveredCode) {
      return 'base-review__region base-review__region--hovered'
    }
    return 'base-review__region'
  }

  const selectOnMap = (code: string) => {
    setSelectedCode(code)
    const input = inputs.current.get(code)
    input?.focus({preventScroll: true})
    input?.scrollIntoView({block: 'nearest'})
  }

  return (
    <section className="base-review" aria-label="Peržiūra">
      <h2 className="heading">Peržiūra</h2>
      <details className="workspace__details" open>
        <summary className="workspace__summary">Pagalba</summary>
        <p className="base-review__help-text">
          Patikrink, ar rasti visi regionai ir ar teisingi jų pavadinimai.
          Spustelk regioną žemėlapyje, kad galėtum keisti jo pavadinimą, arba
          kodą sąraše, kad pamatytum, kur regionas yra. Regionas, ant kurio
          užvesta pelė, nuspalvinamas tamsiai vyšnine spalva, o pasirinktas –
          rausvai.
        </p>
      </details>
      <p className="base-review__count" role="status">
        Rasta regionų: {regions.length}
      </p>
      {regions.length ? (
        <div className="base-review__content">
          {viewBox ? (
            <div className="base-review__map">
              <ZoomControls {...zoomControls} />
              <div className="workspace__canvas" ref={viewportRef}>
                <svg
                  className="base-review__canvas"
                  viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
                  style={zoomedSize(zoomControls.zoom, MAP_HEIGHT_VH)}
                >
                  <image href={svgUrl.trim()} {...viewBox} />
                  {shapes.map(({code, d, transform, fillRule}, index) => (
                    <path
                      key={index}
                      className={regionClass(code)}
                      d={d}
                      transform={transform || undefined}
                      fillRule={fillRule}
                      onClick={() => selectOnMap(code)}
                      {...hover(code)}
                    />
                  ))}
                </svg>
              </div>
            </div>
          ) : null}
          <div className="base-review__scroll">
            <table className="base-review__table">
              <thead>
                <tr>
                  <th className="base-review__heading" scope="col">
                    Kodas
                  </th>
                  <th className="base-review__heading" scope="col">
                    Pavadinimas
                  </th>
                </tr>
              </thead>
              <tbody>
                {regions.map(({code, sourceName}) => (
                  <tr key={code}>
                    <th className="base-review__code" scope="row">
                      <button
                        className="base-review__code-button"
                        type="button"
                        aria-pressed={code === selectedCode}
                        onClick={() => setSelectedCode(code)}
                        {...hover(code)}
                      >
                        {code}
                      </button>
                    </th>
                    <td className="base-review__cell">
                      <input
                        ref={(input) => {
                          if (input) inputs.current.set(code, input)
                          return () => void inputs.current.delete(code)
                        }}
                        className="input base-review__input"
                        type="text"
                        aria-label={`Regiono ${code} pavadinimas`}
                        placeholder={sourceName}
                        value={editedNames.get(code) ?? sourceName}
                        onChange={(e) => setRegionName(code, e.target.value)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <p className="base-review__empty">
          Pakeisk regionų šabloną šaltinio lange.
        </p>
      )}
    </section>
  )
}
