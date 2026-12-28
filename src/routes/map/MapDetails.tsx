import {useState} from 'react'
import {uniqueTags, withoutTags} from './tags.ts'
import {useMapDraft} from './useMapDraft.tsx'

export function MapDetails() {
  const {draft, update, tagHints, isSaving} = useMapDraft()
  const [entry, setEntry] = useState('')
  const {mapCode, source, tags} = draft

  const addTag = () => {
    const tag = entry.trim()
    setEntry('')
    const next = tag ? uniqueTags([...tags, tag]) : tags
    if (next.length > tags.length) update({tags: next})
  }

  return (
    <div className="map-card map-details">
      <div className="map-details__row">
        <div className="map-details__column">
          <label className="map-label map-label--stacked">
            Žemėlapio kodas
            <input
              className="input"
              type="text"
              name="mapCode"
              value={mapCode}
              disabled={isSaving}
              onChange={(e) => update({mapCode: e.target.value})}
            />
          </label>
          <label className="map-label map-label--stacked">
            Šaltiniai
            <textarea
              className="input map-details__sources"
              name="source"
              rows={4}
              value={source}
              disabled={isSaving}
              onChange={(e) => update({source: e.target.value})}
            />
          </label>
        </div>
        <div className="map-details__column">
          <label className="map-label map-label--stacked">
            Žymos
            <input
              className="input"
              type="text"
              name="tag"
              list="map-tag-hints"
              value={entry}
              disabled={isSaving}
              onChange={(e) => setEntry(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTag()
              }}
              onBlur={addTag}
            />
          </label>
          <datalist id="map-tag-hints">
            {withoutTags(tagHints, tags).map((hint) => (
              <option key={hint} value={hint} />
            ))}
          </datalist>
          <button
            className="button map-details__add"
            type="button"
            disabled={isSaving}
            onClick={addTag}
          >
            Pridėti žymą
          </button>
          <ul className="map-details__tags" aria-label="Žymos">
            {tags.map((tag) => (
              <li className="map-details__tag" key={tag}>
                <span className="map-details__name">{tag}</span>
                <button
                  className="button"
                  type="button"
                  aria-label={`Pašalinti žymą ${tag}`}
                  disabled={isSaving}
                  onClick={() =>
                    update({tags: tags.filter((other) => other !== tag)})
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
