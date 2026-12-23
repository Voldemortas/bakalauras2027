import {getSessionFromRequest} from 'src/routes/login/auth.ts'
import type {Guard} from 'src/routes/common/pageConfig.ts'

export type {Guard}

export const isLoggedIn: Guard = (req) => getSessionFromRequest(req) !== null
export const hasRole =
  (role: string): Guard =>
  (req) =>
    getSessionFromRequest(req)?.role === role
export const all =
  (...gs: Guard[]): Guard =>
  async (req) => {
    for (const g of gs) if (!(await g(req))) return false
    return true
  }
export const any =
  (...gs: Guard[]): Guard =>
  async (req) => {
    for (const g of gs) if (await g(req)) return true
    return false
  }
