import {Fragment, useLayoutEffect, useRef, useState} from 'react'
import {plural} from 'src/routes/common/plural.ts'
import {ViewerHeader} from 'src/routes/common/ViewerHeader.tsx'
import {plainText, renderMarkup} from 'src/routes/map/markup.tsx'
import type {GroupMap} from './getGroupParams.ts'

const SHOWN_CODES = 5

function useOverflow(isMeasured: boolean) {
  const rowRef = useRef<HTMLHeadingElement>(null)
  const contentRef = useRef<HTMLSpanElement>(null)
  const [isOverflowing, setOverflowing] = useState(false)

  useLayoutEffect(() => {
    if (!isMeasured) return
    const measure = () =>
      setOverflowing(
        contentRef.current!.offsetWidth > rowRef.current!.clientWidth
      )
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rowRef.current!)
    return () => observer.disconnect()
  })

  return {rowRef, contentRef, isOverflowing}
}

export function GroupHeader({
  maps,
  path,
  linkPath,
  isDataOnly,
}: {
  maps: GroupMap[]
  path: string
  linkPath?: string
  isDataOnly?: boolean
}) {
  const [isExpanded, setExpanded] = useState(false)
  const {rowRef, contentRef, isOverflowing} = useOverflow(!isExpanded)
  const codes = [...new Set(maps.map(({mapCode}) => mapCode).filter(Boolean))]
  const hidden = codes.length - SHOWN_CODES
  const combination = `${maps.length} ${plural(maps.length, 'žemėlapio', 'žemėlapių', 'žemėlapių')} kombinacija`
  const isCombination = maps.length > 1
  const showAll = isCombination
    ? `Rodyti visus ${maps.length} ${plural(maps.length, 'pavadinimą', 'pavadinimus', 'pavadinimų')}`
    : 'Rodyti visą pavadinimą'
  const toggle = () => setExpanded(!isExpanded)

  return (
    <ViewerHeader
      path={path}
      linkPath={linkPath}
      isDataOnly={isDataOnly}
      embedTitle={isCombination ? combination : plainText(maps[0]!.name)}
      meta={
        codes.length ? (
          <p className="map-viewer__breadcrumb">
            {(isExpanded ? codes : codes.slice(0, SHOWN_CODES)).map((code) => (
              <span className="map-viewer__code viewer-header__chip" key={code}>
                {code}
              </span>
            ))}
            {hidden > 0 ? (
              <button
                className="viewer-header__more"
                type="button"
                aria-expanded={isExpanded}
                onClick={toggle}
              >
                {isExpanded ? 'mažiau' : `+${hidden} daugiau`}
              </button>
            ) : null}
          </p>
        ) : null
      }
    >
      <div className="viewer-header__title-row">
        <h1
          className={`heading map-viewer__title viewer-header__name${isExpanded ? ' viewer-header__name--expanded' : ''}`}
          ref={rowRef}
        >
          {isOverflowing && isCombination ? `${combination}: ` : null}
          <span ref={contentRef}>
            {maps.map((map, index) => (
              <Fragment key={map.id}>
                {index ? ' + ' : null}
                {renderMarkup(map.name)}
              </Fragment>
            ))}
          </span>
        </h1>
        {isOverflowing ? (
          <button
            className="viewer-header__toggle"
            type="button"
            aria-expanded={isExpanded}
            onClick={toggle}
          >
            {isExpanded ? 'Rodyti mažiau' : showAll}
          </button>
        ) : null}
      </div>
    </ViewerHeader>
  )
}
