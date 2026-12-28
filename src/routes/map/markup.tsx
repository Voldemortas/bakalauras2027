import type {ReactNode} from 'react'

const TAGS = {
  '**': 'strong',
  '//': 'em',
  __: 'u',
  '^^': 'sup',
  ',,': 'sub',
} as const

const MARKED = /(\*\*|__|\^\^|,,|(?<!:)\/\/)(.+?)(?<!:)\1/su

export function renderMarkup(text: string): ReactNode {
  const match = MARKED.exec(text)
  if (!match) return text
  const [marked, marker, inner] = match
  const Tag = TAGS[marker as keyof typeof TAGS]
  return (
    <>
      {text.slice(0, match.index)}
      <Tag>{renderMarkup(inner!)}</Tag>
      {renderMarkup(text.slice(match.index + marked.length))}
    </>
  )
}
