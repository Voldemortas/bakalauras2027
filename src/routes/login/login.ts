import {createSession, sessionCookie, USERS} from 'src/routes/login/auth.ts'

export async function handleLoginPost(req: Request): Promise<Response> {
  const form = await req.formData()
  const username = String(form.get('username') ?? '')
  const password = String(form.get('password') ?? '')

  const user = USERS.find((u) => u.name === username)
  if (user && (await Bun.password.verify(password, user.passwordHash))) {
    const token = createSession(user.name)
    return new Response(null, {
      status: 303,
      headers: {
        Location: '/upload',
        'Set-Cookie': sessionCookie(token),
      },
    })
  }

  return new Response(null, {
    status: 303,
    headers: {Location: '/login?error=1'},
  })
}
