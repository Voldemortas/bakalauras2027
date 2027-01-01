import type {ComponentType, ReactNode} from 'react'
import {useAddressPath} from 'src/routes/common/address.ts'
import {Icon} from 'src/routes/common/Icon.tsx'
import type {Role} from 'src/routes/login/auth.ts'

export type Viewer = {role: Role | null}

const ROLE_NAMES: Record<Role, string> = {
  admin: 'Administratorius',
  editor: 'Redaktorius',
}

const MAP_ICON =
  'M15 19l-6-2.1-4.65 1.8A1 1 0 0 1 3 17.75V5.7a1 1 0 0 1 .65-.95L9 3l6 2.1 4.65-1.8A1 1 0 0 1 21 4.25V16.3a1 1 0 0 1-.65.95ZM14 16.55V6.85l-4-1.4v9.7ZM16 16.55l3-1V5.7l-3 1.15ZM5 18.3l3-1.15V5.45l-3 1Z'
const SIGN_IN_ICON =
  'M12 21v-2h7V5h-7V3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2Zm-2-4-1.4-1.45L11.15 13H3v-2h8.15L8.6 8.45 10 7l5 5Z'
const SIGN_OUT_ICON =
  'M5 21a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7v2H5v14h7v2Zm11-4-1.4-1.45L17.15 13H9v-2h8.15L14.6 8.45 16 7l5 5Z'
const SETTINGS_ICON =
  'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.47.41l-.36 2.54a7.4 7.4 0 0 0-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58a7.5 7.5 0 0 0 0 1.88l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54a7.4 7.4 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61ZM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2Z'

const LIST_TABS = [
  {label: 'Žemėlapiai', href: '/map/list'},
  {label: 'Pagrindai', href: '/base/list'},
]

function isDigitising(path: string) {
  return (
    path.startsWith('/base/') ||
    /^\/map\/(list|new|[^/]+\/(edit|copy))$/.test(path)
  )
}

function navItems(role: Role | null, path: string) {
  return [
    {
      label: 'Žemėlapiai',
      href: '/',
      isCurrent:
        path === '/' || (path.startsWith('/map/') && !isDigitising(path)),
    },
    {
      label: 'Persidengimai',
      href: '/group',
      isCurrent:
        path === '/group' || /^\/(group|overlay|similarity)\//.test(path),
    },
    ...(role
      ? [
          {
            label: 'Skaitmeninimas',
            href: '/map/list',
            isCurrent: isDigitising(path),
          },
        ]
      : []),
    ...(role === 'admin'
      ? [
          {
            label: 'Administravimas',
            href: '/admin',
            isCurrent: path === '/admin',
          },
        ]
      : []),
  ]
}

export function Layout({
  role,
  path,
  children,
}: Viewer & {path: string; children: ReactNode}) {
  return (
    <div className="layout">
      <header className="site-header">
        <a className="site-header__brand" href="/">
          <span className="site-header__logo">
            <Icon path={MAP_ICON} />
          </span>
          Kalbinių žemėlapių sistema
        </a>
        <nav className="site-header__nav" aria-label="Pagrindinė navigacija">
          {navItems(role, path).map(({label, href, isCurrent}) => (
            <a
              className="site-header__link"
              href={href}
              aria-current={
                isCurrent ? (path === href ? 'page' : 'true') : undefined
              }
              key={label}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="site-header__account">
          {role ? (
            <>
              <a
                className="site-header__role"
                href="/user"
                title="Vartotojo nustatymai"
                aria-label={`${ROLE_NAMES[role]} – vartotojo nustatymai`}
                aria-current={path === '/user' ? 'page' : undefined}
              >
                {ROLE_NAMES[role]}
                <Icon path={SETTINGS_ICON} />
              </a>
              <form method="post" action="/logout">
                <button className="button site-header__action" type="submit">
                  <Icon path={SIGN_OUT_ICON} />
                  Atsijungti
                </button>
              </form>
            </>
          ) : (
            <a className="button site-header__action" href="/login">
              <Icon path={SIGN_IN_ICON} />
              Prisijungti
            </a>
          )}
        </div>
      </header>
      {role === 'admin' && LIST_TABS.some(({href}) => href === path) ? (
        <nav className="site-tabs" aria-label="Skaitmeninimo skyriai">
          {LIST_TABS.map(({label, href}) => (
            <a
              className="site-tabs__link"
              href={href}
              aria-current={href === path ? 'page' : undefined}
              key={label}
            >
              {label}
            </a>
          ))}
        </nav>
      ) : null}
      <div className="layout__content">{children}</div>
      <footer className="site-footer">
        <p className="site-footer__text">Andrius Simanaitis © 2027</p>
        <p className="site-footer__text site-footer__text--mono">{path}</p>
      </footer>
    </div>
  )
}

export function withLayout<Props extends object>(Page: ComponentType<Props>) {
  return function PageWithLayout(props: Props) {
    const {viewer} = globalThis as {viewer?: Viewer}
    const path = useAddressPath()
    return (
      <Layout role={viewer?.role ?? null} path={path}>
        <Page {...props} />
      </Layout>
    )
  }
}
