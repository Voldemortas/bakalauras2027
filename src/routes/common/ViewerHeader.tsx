import {useRef, useState, type ReactNode} from 'react'
import {Popup} from './Popup.tsx'

const escapeAttribute = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')

const urlOf = (path: string) => `${window.location.origin}${path}`

const iframeOf = (url: string, title: string) =>
  `<iframe src="${url}/embedded" width="100%" height="640" style="border:0;" loading="lazy" title="${escapeAttribute(title)}"></iframe>`

function ExportLink({href, text}: {href: string; text: string}) {
  return (
    <a className="button" href={href} target="_blank">
      {text}
    </a>
  )
}

function ShareField({
  label,
  value,
  isPrimary,
  isCopied,
  onCopied,
}: {
  label: string
  value: string
  isPrimary?: boolean
  isCopied: boolean
  onCopied: (value: string) => void
}) {
  const fieldRef = useRef<HTMLInputElement>(null)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      onCopied(value)
    } catch {
      fieldRef.current!.select()
    }
  }

  return (
    <div className="share-popup__section">
      <h2 className="share-popup__label">{label}</h2>
      <div className="share-popup__row">
        <input
          className="input share-popup__field"
          ref={fieldRef}
          aria-label={label}
          readOnly
          value={value}
          onFocus={(event) => event.target.select()}
        />
        <button
          className={`button share-popup__copy${isPrimary ? ' button--primary' : ''}`}
          type="button"
          onClick={copy}
        >
          {isCopied ? 'Nukopijuota' : 'Kopijuoti'}
        </button>
      </div>
    </div>
  )
}

function SharePopup({link, code}: {link: string; code: string}) {
  const [copied, setCopied] = useState('')

  return (
    <div className="share-popup" role="dialog" aria-label="Dalintis">
      <ShareField
        label="Tiesioginė nuoroda"
        value={link}
        isPrimary
        isCopied={copied === link}
        onCopied={setCopied}
      />
      <ShareField
        label="Įterpti (iframe)"
        value={code}
        isCopied={copied === code}
        onCopied={setCopied}
      />
    </div>
  )
}

export function ViewerHeader({
  path,
  linkPath = path,
  isDataOnly,
  embedTitle = '',
  lead,
  menu,
  children,
}: {
  path?: string
  linkPath?: string
  isDataOnly?: boolean
  embedTitle?: string
  lead: ReactNode
  menu?: ReactNode
  children?: ReactNode
}) {
  return (
    <header
      className={
        children ? 'viewer-header viewer-header--stacked' : 'viewer-header'
      }
    >
      <div className="viewer-header__bar">
        <div className="viewer-header__lead">{lead}</div>
        {children}
        <div className="share-buttons">
          {path === undefined ? null : (
            <>
              {isDataOnly ? null : (
                <>
                  <Popup
                    className="share-buttons__share"
                    toggleClassName="share-buttons__toggle"
                    toggle="Dalintis"
                  >
                    <SharePopup
                      link={urlOf(linkPath!)}
                      code={iframeOf(urlOf(path), embedTitle)}
                    />
                  </Popup>
                  <ExportLink href={`${path}/svg`} text="SVG" />
                </>
              )}
              <ExportLink href={`${path}/json`} text="JSON" />
            </>
          )}
          {menu}
        </div>
      </div>
    </header>
  )
}
