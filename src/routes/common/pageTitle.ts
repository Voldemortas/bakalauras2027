const SITE_NAME = 'Kalbinių žemėlapių sistema'

export function pageTitle(name?: string): string {
  return name ? `${name} – ${SITE_NAME}` : SITE_NAME
}
