import {useRef, useState} from 'react'
import {useZoom} from 'src/routes/common/useZoom.ts'
import {ZoomControls} from 'src/routes/common/ZoomControls.tsx'
import {useBaseForm} from './useBaseForm.tsx'
import {zoomedFill} from './zoomedSize.ts'

export function RegionsWindow() {
  const {svgUrl, viewBox, regions, outlines, editedNames, setRegionName} =
    useBaseForm()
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
      return 'base-regions__region base-regions__region--selected'
    }
    if (code === hoveredCode) {
      return 'base-regions__region base-regions__region--hovered'
    }
    return 'base-regions__region'
  }

  const selectOnMap = (code: string) => {
    setSelectedCode(code)
    const input = inputs.current.get(code)
    input?.focus({preventScroll: true})
    input?.scrollIntoView({block: 'nearest'})
  }

  return (
    <section className="base-regions" aria-label="Peržiūra">
      <p className="base-regions__count" role="status">
        Rasta regionų: {regions.length}
      </p>
      {regions.length ? (
        <div className="base-regions__content">
          {viewBox ? (
            <div className="base-regions__map">
              <ZoomControls {...zoomControls} />
              <div
                className="workspace__canvas zoom__viewport"
                ref={viewportRef}
              >
                <svg
                  className="base-regions__canvas"
                  viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
                  style={zoomedFill(zoomControls.zoom)}
                >
                  <image href={svgUrl.trim()} {...viewBox} />
                  {outlines.map(({code, d, transform, fillRule}, index) => (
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
          <div className="base-regions__side">
            <details className="workspace__details" open>
              <summary className="workspace__summary">Pagalba</summary>
              <p className="base-regions__help-text">
                Patikrink, ar rasti visi regionai ir ar teisingi jų pavadinimai.
                Spustelk regioną žemėlapyje, kad galėtum keisti jo pavadinimą,
                arba kodą sąraše, kad pamatytum, kur regionas yra. Regionas, ant
                kurio užvesta pelė, nuspalvinamas tamsiai vyšnine spalva, o
                pasirinktas – rausvai.
              </p>
            </details>
            <div className="base-regions__scroll">
              <table className="base-regions__table">
                <thead>
                  <tr>
                    <th className="base-regions__heading" scope="col">
                      Kodas
                    </th>
                    <th className="base-regions__heading" scope="col">
                      Pavadinimas
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {regions.map(({code, sourceName}) => (
                    <tr key={code}>
                      <th className="base-regions__code" scope="row">
                        <button
                          className="base-regions__code-button"
                          type="button"
                          aria-pressed={code === selectedCode}
                          onClick={() => setSelectedCode(code)}
                          {...hover(code)}
                        >
                          {code}
                        </button>
                      </th>
                      <td className="base-regions__cell">
                        <input
                          ref={(input) => {
                            if (input) inputs.current.set(code, input)
                            return () => void inputs.current.delete(code)
                          }}
                          className="input base-regions__input"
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
        </div>
      ) : (
        <p className="base-regions__empty">
          Pakeisk regionų šabloną šaltinio lange.
        </p>
      )}
    </section>
  )
}
