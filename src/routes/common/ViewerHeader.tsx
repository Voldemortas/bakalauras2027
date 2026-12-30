import {useRef, useState, type ReactNode} from 'react'
import {Icon} from './Icon.tsx'

const LINK_ICON =
  'M11 17H7a5 5 0 0 1 0-10h4v2H7a3 3 0 0 0 0 6h4Zm-3-4v-2h8v2Zm5 4v-2h4a3 3 0 0 0 0-6h-4V7h4a5 5 0 0 1 0 10Z'
const CODE_ICON =
  'M8 18l-6-6 6-6 1.4 1.4L4.8 12l4.6 4.6Zm8 0-1.4-1.4 4.6-4.6-4.6-4.6L16 6l6 6Z'
const SVG_ICON = 'M12 2l10 10-10 10L2 12Zm0 2.8L4.8 12l7.2 7.2 7.2-7.2Z'
const JSON_ICON =
  'M14 20v-2h3a1 1 0 0 0 1-1v-2a3 3 0 0 1 2.2-2.9v-.2A3 3 0 0 1 18 9V7a1 1 0 0 0-1-1h-3V4h3a3 3 0 0 1 3 3v2a1 1 0 0 0 1 1h1v4h-1a1 1 0 0 0-1 1v2a3 3 0 0 1-3 3Zm-7 0a3 3 0 0 1-3-3v-2a1 1 0 0 0-1-1H2v-4h1a1 1 0 0 0 1-1V7a3 3 0 0 1 3-3h3v2H7a1 1 0 0 0-1 1v2a3 3 0 0 1-2.2 2.9v.2A3 3 0 0 1 6 15v2a1 1 0 0 0 1 1h3v2Z'
const COPY_ICON =
  'M9 18a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2Zm0-2h9V4H9Zm-4 6a2 2 0 0 1-2-2V6h2v14h11v2Z'
const CLOSE_ICON =
  'M6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5l5.6 5.6L17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6Z'

const escapeAttribute = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')

const iframeOf = (url: string, title: string) =>
  `<iframe src="${url}/embedded.html" width="100%" height="640" style="border:0;" loading="lazy" title="${escapeAttribute(title)}"></iframe>`

function ExportLink({
  href,
  icon,
  text,
}: {
  href: string
  icon: string
  text: string
}) {
  return (
    <a
      className="share-buttons__action share-buttons__action--code"
      href={href}
      target="_blank"
    >
      <Icon path={icon} />
      {text}
    </a>
  )
}

function EmbedCode({code, onClose}: {code: string; onClose: () => void}) {
  const [copied, setCopied] = useState('')
  const fieldRef = useRef<HTMLTextAreaElement>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(code)
    } catch {
      fieldRef.current!.select()
    }
  }

  return (
    <section className="embed-code">
      <div className="embed-code__bar">
        <h2 className="embed-code__title">
          <Icon path={CODE_ICON} />
          Įterpimo kodas (iframe)
        </h2>
        <button
          className="button embed-code__copy"
          type="button"
          onClick={copy}
        >
          <Icon path={COPY_ICON} />
          {copied === code ? 'Nukopijuota' : 'Kopijuoti kodą'}
        </button>
        <button
          className="embed-code__close"
          type="button"
          aria-label="Uždaryti"
          onClick={onClose}
        >
          <Icon path={CLOSE_ICON} />
        </button>
      </div>
      <textarea
        className="input embed-code__field"
        ref={fieldRef}
        aria-label="Įterpimo kodas"
        rows={2}
        readOnly
        value={code}
        onFocus={(event) => event.target.select()}
      />
    </section>
  )
}

export function ViewerHeader({
  path,
  viewHref = `${path}/view`,
  isDataOnly,
  embedTitle,
  meta,
  children,
}: {
  path: string
  viewHref?: string
  isDataOnly?: boolean
  embedTitle: string
  meta: ReactNode
  children: ReactNode
}) {
  const [isCodeShown, setCodeShown] = useState(false)

  return (
    <header className="viewer-header">
      <div className="viewer-header__bar">
        <div className="viewer-header__meta">{meta}</div>
        <div className="share-buttons">
          {isDataOnly ? null : (
            <div
              className="share-buttons__group"
              role="group"
              aria-label="Dalintis"
            >
              <a
                className="share-buttons__action"
                href={viewHref}
                target="_blank"
              >
                <Icon path={LINK_ICON} />
                Tiesioginė nuoroda
              </a>
              <button
                className="share-buttons__action share-buttons__action--embed"
                type="button"
                aria-expanded={isCodeShown}
                onClick={() => setCodeShown(!isCodeShown)}
              >
                <Icon path={CODE_ICON} />
                Įterpti (iframe)
              </button>
            </div>
          )}
          <div
            className="share-buttons__group"
            role="group"
            aria-label="Eksportuoti"
          >
            {isDataOnly ? null : (
              <ExportLink
                href={`${path}/generated.svg`}
                icon={SVG_ICON}
                text="SVG"
              />
            )}
            <ExportLink
              href={`${path}/data.json`}
              icon={JSON_ICON}
              text="JSON"
            />
          </div>
        </div>
      </div>
      {children}
      {isCodeShown && !isDataOnly ? (
        <EmbedCode
          code={iframeOf(`${window.location.origin}${path}`, embedTitle)}
          onClose={() => setCodeShown(false)}
        />
      ) : null}
    </header>
  )
}
