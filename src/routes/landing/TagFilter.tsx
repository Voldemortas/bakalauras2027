import {hasTag, uniqueTags, withoutTags} from 'src/routes/map/tags.ts'
import type {BrowsedMap} from './getLandingParams.ts'
import {FilterMenu} from './FilterMenu.tsx'

const TAG =
  'M3 3h8.6l9.4 9.4-8.6 8.6L3 11.6zm2 2v5.8l7.4 7.4 5.8-5.8L10.8 5zm3 1.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z'

export function TagFilter({
  maps,
  baseId,
  checked,
  onChange,
}: {
  maps: BrowsedMap[]
  baseId: string
  checked: string[]
  onChange: (tags: string[]) => void
}) {
  const ofBase = maps.filter((map) => map.baseId === baseId)
  const tags = uniqueTags([
    ...ofBase.flatMap((map) => map.tags),
    ...checked,
  ]).sort((a, b) => a.localeCompare(b, 'lt'))

  return (
    <FilterMenu
      name="tags"
      label="Žymos"
      text="Žymos"
      count={checked.length || undefined}
      iconPath={TAG}
    >
      {() => (
        <>
          <div className="filter-menu__header">
            <h3 className="filter-menu__title">
              Filtruoti pagal žymas ({tags.length})
            </h3>
            <button
              className="filter-menu__clear"
              type="button"
              disabled={!checked.length}
              onClick={() => onChange([])}
            >
              Išvalyti
            </button>
          </div>
          <ul className="filter-menu__list">
            {tags.map((tag) => (
              <li key={tag}>
                <label className="filter-menu__check">
                  <input
                    className="filter-menu__checkbox"
                    type="checkbox"
                    checked={hasTag(checked, tag)}
                    onChange={(event) =>
                      onChange(
                        event.target.checked
                          ? [...checked, tag]
                          : withoutTags(checked, [tag])
                      )
                    }
                  />
                  <span className="filter-menu__name">{tag}</span>
                  <span className="filter-menu__count">
                    {ofBase.filter((map) => hasTag(map.tags, tag)).length}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </FilterMenu>
  )
}
