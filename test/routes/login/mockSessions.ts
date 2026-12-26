import {spyOn} from 'bun:test'
import * as auth from 'src/routes/login/auth.ts'

type Session = NonNullable<ReturnType<typeof auth.validateSession>>

export function mockSessions(sessions: Record<string, Session['role']>) {
  const active = new Map(Object.entries(sessions))
  const spies = [
    spyOn(auth, 'getSessionFromRequest').mockImplementation((req) => {
      const token = auth.getSessionToken(req)
      const role = token ? active.get(token) : undefined
      return role ? {username: role, role} : null
    }),
    spyOn(auth, 'removeSession').mockImplementation((token) => {
      active.delete(token)
    }),
  ]

  return () => spies.forEach((spy) => spy.mockRestore())
}
