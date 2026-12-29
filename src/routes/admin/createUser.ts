import {getDatabase} from 'src/db/connection.ts'
import {createBase58Id} from 'src/db/id.ts'
import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {NO_STORE} from 'src/routes/common/responses.ts'
import {rejected} from 'src/routes/map/mapChecks.ts'

const USERNAME = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,31}$/u

function isTaken(username: string): boolean {
  const wanted = username.toLowerCase()
  return getDatabase()
    .query<{username: string}, []>('SELECT username FROM users')
    .all()
    .some((user) => user.username.toLowerCase() === wanted)
}

export async function createUser(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const body = (await req.json().catch(() => null)) as {
    username?: unknown
  } | null
  if (typeof body?.username !== 'string') {
    return rejected(['Neteisingi duomenys.'])
  }
  const username = body.username.trim()
  if (!USERNAME.test(username)) {
    return rejected([
      'Vardą gali sudaryti iki 32 raidžių, skaitmenų ir ženklų „.“, „_“, „-“, o pradėti jį turi raidė arba skaitmuo.',
    ])
  }

  const password = createBase58Id() + createBase58Id()
  const passwordHash = await Bun.password.hash(password, 'argon2id')
  if (isTaken(username)) return rejected(['Toks vartotojas jau yra.'])
  getDatabase()
    .query(
      "INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'editor')"
    )
    .run(username, passwordHash)

  return Response.json(
    {username, password},
    {status: 201, headers: {'Cache-Control': NO_STORE}}
  )
}
