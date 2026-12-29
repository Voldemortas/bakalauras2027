import {Fragment} from 'react'

const URL_PATTERN = /((?:https?:\/\/|www\.)[^\s<>"„“”]+)/gi
const PUNCTUATION = ".,;:!?'"
const BRACKETS: Record<string, string> = {')': '(', ']': '['}

const count = (text: string, char: string) => text.split(char).length - 1

function trimUrl(url: string): string {
  const last = url.at(-1)!
  const opening = BRACKETS[last]
  const isTrailing =
    PUNCTUATION.includes(last) ||
    (opening !== undefined && count(url, last) > count(url, opening))
  return isTrailing ? trimUrl(url.slice(0, -1)) : url
}

function linkify(line: string) {
  return line.split(URL_PATTERN).map((part, index) => {
    if (index % 2 === 0) return part
    const url = trimUrl(part)
    return (
      <Fragment key={index}>
        <a
          className="map-sources__link"
          href={url.startsWith('www.') ? `https://${url}` : url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {url}
        </a>
        {part.slice(url.length)}
      </Fragment>
    )
  })
}

export function MapSources({source}: {source: string}) {
  if (!source) return null

  return (
    <section className="map-sources">
      <h2 className="subheading">Šaltiniai</h2>
      <p className="map-sources__text">
        {source.split(/\r?\n/).map((line, index) => (
          <Fragment key={index}>
            {index ? <br /> : null}
            {linkify(line)}
          </Fragment>
        ))}
      </p>
    </section>
  )
}
