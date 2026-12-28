import type {Viewer} from 'src/routes/common/Layout.tsx'
import {getSessionFromRequest} from 'src/routes/login/auth.ts'

export function getViewer(req?: Request): Viewer {
  try {
    return {role: (req && getSessionFromRequest(req)?.role) ?? null}
  } catch (error) {
    console.error(error)
    return {role: null}
  }
}
