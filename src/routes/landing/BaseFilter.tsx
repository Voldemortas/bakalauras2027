import type {BrowsedMap} from './getLandingParams.ts'
import {FilterMenu} from './FilterMenu.tsx'

const basesOf = (maps: BrowsedMap[]) =>
  Array.from(
    Map.groupBy(maps, (map) => map.baseId),
    ([id, ofBase]) => ({
      id,
      name: ofBase[0]!.baseName,
      count: ofBase.length,
    })
  ).sort((a, b) => a.name.localeCompare(b.name, 'lt'))

export function BaseFilter({
  maps,
  baseId,
  isLocked,
  onPick,
}: {
  maps: BrowsedMap[]
  baseId: string
  isLocked: boolean
  onPick: (baseId: string) => void
}) {
  const options = basesOf(maps)
  const chosen = options.find(({id}) => id === baseId)

  return (
    <FilterMenu
      name="base"
      label="Pagrindas"
      isNamed={chosen !== undefined}
      text={chosen?.name ?? 'Pagrindas'}
      count={chosen?.count}
      isDisabled={isLocked || !chosen}
    >
      {(close) => (
        <ul className="filter-menu__list">
          {options.map(({id, name, count}) => (
            <li key={id}>
              <button
                className="filter-menu__option"
                type="button"
                aria-pressed={id === baseId}
                onClick={() => {
                  close()
                  onPick(id)
                }}
              >
                <span className="filter-menu__name">{name}</span>
                <span className="filter-menu__count">{count}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </FilterMenu>
  )
}
