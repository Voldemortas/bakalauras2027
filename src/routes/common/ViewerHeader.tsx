import {useEffect, useRef, useState, type ReactNode} from 'react'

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
    <a className="button share-buttons__export" href={href} target="_blank">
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

function Share({link, code}: {link: string; code: string}) {
  const [isOpen, setOpen] = useState(false)
  const shareRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const onPress = (event: Event) => {
      if (!shareRef.current!.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current!.focus()
    }
    document.addEventListener('pointerdown', onPress, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  return (
    <div
      className="share-buttons__share"
      ref={shareRef}
      onBlur={({currentTarget, relatedTarget}) => {
        if (relatedTarget && !currentTarget.contains(relatedTarget)) {
          setOpen(false)
        }
      }}
    >
      <button
        className="button share-buttons__toggle"
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
      >
        Dalintis
      </button>
      {isOpen ? <SharePopup link={link} code={code} /> : null}
    </div>
  )
}

export function ViewerHeader({
  path,
  linkPath = path,
  isDataOnly,
  embedTitle,
  meta,
  children,
}: {
  path: string
  linkPath?: string
  isDataOnly?: boolean
  embedTitle: string
  meta: ReactNode
  children: ReactNode
}) {
  return (
    <header className="viewer-header">
      <div className="viewer-header__bar">
        <div className="viewer-header__meta">{meta}</div>
        <div className="share-buttons">
          {isDataOnly ? null : (
            <>
              <Share
                link={urlOf(linkPath)}
                code={iframeOf(urlOf(path), embedTitle)}
              />
              <ExportLink href={`${path}/svg`} text="SVG" />
            </>
          )}
          <ExportLink href={`${path}/json`} text="JSON" />
        </div>
      </div>
      {children}
    </header>
  )
}
