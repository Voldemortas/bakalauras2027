import {
  clearSessionCookie,
  getSessionToken,
  removeSession,
} from 'src/routes/login/auth.ts'

export function handleLogout(req: Request): Response {
  const token = getSessionToken(req)
  if (token) removeSession(token)
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/login',
      'Set-Cookie': clearSessionCookie(),
    },
  })
}
