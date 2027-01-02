import type {MouseEvent, ReactNode} from 'react'
import {plural} from 'src/routes/common/plural.ts'
import {ViewerHeader} from 'src/routes/common/ViewerHeader.tsx'
import {plainText} from 'src/routes/map/markup.tsx'
import type {GroupMap} from './getGroupParams.ts'

export type GroupControls = {
  onRemove?: (id: string) => void
  onClear?: () => void
  children?: ReactNode
}

function titleOf(maps: {name: string}[]) {
  if (maps.length === 1) return plainText(maps[0]!.name)
  return `${maps.length} ${plural(maps.length, 'žemėlapio', 'žemėlapių', 'žemėlapių')} kombinacija`
}

function focusNeighbour(button: Element) {
  const chip = button.parentElement!
  const neighbour = chip.nextElementSibling ?? chip.previousElementSibling
  neighbour?.querySelector('button')!.focus()
}

export function GroupHeader({
  maps,
  path,
  linkPath,
  isDataOnly,
  onRemove,
  onClear,
  children,
}: GroupControls & {
  maps: Pick<GroupMap, 'id' | 'name' | 'mapCode'>[]
  path?: string
  linkPath?: string
  isDataOnly?: boolean
}) {
  const remove = (id: string, event: MouseEvent) => {
    focusNeighbour(event.currentTarget)
    onRemove!(id)
  }

  return (
    <ViewerHeader
      path={path}
      linkPath={linkPath}
      isDataOnly={isDataOnly}
      embedTitle={titleOf(maps)}
      lead={
        <>
          <div className="viewer-header__maps">
            {maps.map(({id, name, mapCode}) => {
              const label = mapCode || plainText(name)
              return (
                <span
                  className="viewer-header__chip viewer-header__map"
                  title={plainText(name)}
                  key={id}
                >
                  <span className="map-viewer__code viewer-header__label">
                    {label}
                  </span>
                  {onRemove ? (
                    <button
                      className="viewer-header__remove"
                      type="button"
                      aria-label={`Pašalinti ${label}`}
                      onClick={(event) => remove(id, event)}
                    >
                      ×
                    </button>
                  ) : null}
                </span>
              )
            })}
          </div>
          {onClear && maps.length ? (
            <button
              className="viewer-header__clear"
              type="button"
              onClick={onClear}
            >
              Išvalyti visus
            </button>
          ) : null}
        </>
      }
    >
      {children}
    </ViewerHeader>
  )
}
