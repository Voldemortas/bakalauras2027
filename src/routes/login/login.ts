import {createSession, findUser, sessionCookie} from 'src/routes/login/auth.ts'

async function logIn(req: Request): Promise<Response | null> {
  const form = await req.formData()
  const username = String(form.get('username') ?? '')
  const password = String(form.get('password') ?? '')

  const user = findUser(username)
  if (user && (await Bun.password.verify(password, user.passwordHash))) {
    const token = createSession(user.username)
    return new Response(null, {
      status: 303,
      headers: {
        Location: '/',
        'Set-Cookie': sessionCookie(token),
      },
    })
  }

  return null
}

export function handleLoginPost(
  failedPage: (req: Request) => Promise<Response>
) {
  return async (req: Request): Promise<Response> => {
    const loggedIn = await logIn(req)
    if (loggedIn) return loggedIn

    const page = await failedPage(req)
    return new Response(page.body, {status: 401, headers: page.headers})
  }
}
