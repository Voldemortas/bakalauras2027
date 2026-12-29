import {afterEach, beforeEach, describe, expect, test} from 'bun:test'
import {
  createSession,
  findUser,
  validateSession,
} from 'src/routes/login/auth.ts'
import {getUserParams} from 'src/routes/user/getUserParams.ts'
import {handleInfoPut} from 'src/routes/user/updateInfo.ts'
import {handlePasswordPut} from 'src/routes/user/updatePassword.ts'
import {useTestDatabase} from 'test/db/testDatabase.ts'

let database: Awaited<ReturnType<typeof useTestDatabase>>

beforeEach(async () => {
  database = await useTestDatabase()
})

afterEach(() => database.cleanup())

function request(body: unknown, token?: string) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    headers: new Headers(token ? {cookie: `session=${token}`} : {}),
    json: async () => JSON.parse(text),
  } as unknown as Request
}

const info = (username: string) =>
  database.db
    .query<{disclosed_info: string | null}, [string]>(
      'SELECT disclosed_info FROM users WHERE username = ?'
    )
    .get(username)!.disclosed_info

const hasPassword = (username: string, password: string) =>
  Bun.password.verify(password, findUser(username)!.passwordHash)

const change = {currentPassword: 'pass', newPassword: 'naujas-slaptas'}

describe('getUserParams', () => {
  test('gives the signed in user their name and disclosed info', () => {
    database.db.run(
      "UPDATE users SET disclosed_info = 'Vardenis' WHERE username = 'editor'"
    )
    expect(getUserParams(request({}, createSession('editor')))).toEqual({
      username: 'editor',
      disclosedInfo: 'Vardenis',
    })
    expect(getUserParams(request({}, createSession('admin')))).toEqual({
      username: 'admin',
      disclosedInfo: '',
    })
  })

  test('gives nothing to a visitor', () => {
    expect(getUserParams(request({}))).toBeNull()
  })
})

describe('handleInfoPut', () => {
  test('saves the trimmed info of the signed in user only', async () => {
    const response = await handleInfoPut(
      request(
        {disclosedInfo: '  Vardenis, VU  ', username: 'admin'},
        createSession('editor')
      )
    )

    expect(response.status).toBe(204)
    expect(info('editor')).toBe('Vardenis, VU')
    expect(info('admin')).toBeNull()
  })

  test('removes the info when it is blank', async () => {
    database.db.run("UPDATE users SET disclosed_info = 'Vardenis'")

    await handleInfoPut(request({disclosedInfo: '  '}, createSession('editor')))

    expect(info('editor')).toBeNull()
  })

  test.each(['{', 'null', '{}', '{"disclosedInfo": 1}'])(
    'rejects %s',
    async (body) => {
      const response = await handleInfoPut(
        request(body, createSession('editor'))
      )

      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({errors: ['Neteisingi duomenys.']})
    }
  )

  test('does not exist for a visitor', async () => {
    const response = await handleInfoPut(request({disclosedInfo: 'x'}))

    expect(response.status).toBe(404)
    expect(info('editor')).toBeNull()
  })
})

describe('handlePasswordPut', () => {
  test('stores the new password as an argon2id hash', async () => {
    const response = await handlePasswordPut(
      request(change, createSession('editor'))
    )

    expect(response.status).toBe(204)
    expect(findUser('editor')!.passwordHash).toStartWith('$argon2id$')
    expect(await hasPassword('editor', 'naujas-slaptas')).toBe(true)
    expect(await hasPassword('admin', 'admin')).toBe(true)
  })

  test('ends the other sessions of the user but not this one', async () => {
    const current = createSession('editor')
    const other = createSession('editor')
    const stranger = createSession('admin')

    await handlePasswordPut(request(change, current))

    expect(validateSession(current)).not.toBeNull()
    expect(validateSession(other)).toBeNull()
    expect(validateSession(stranger)).not.toBeNull()
  })

  test.each([
    [
      {...change, currentPassword: 'wrong'},
      'Dabartinis slaptažodis neteisingas.',
    ],
    [
      {...change, newPassword: '1234567'},
      'Naują slaptažodį turi sudaryti bent 8 simboliai.',
    ],
    [{currentPassword: 'pass'}, 'Neteisingi duomenys.'],
    [null, 'Neteisingi duomenys.'],
    ['{', 'Neteisingi duomenys.'],
  ])('rejects %o', async (body, error) => {
    const other = createSession('editor')

    const response = await handlePasswordPut(
      request(body, createSession('editor'))
    )

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({errors: [error]})
    expect(await hasPassword('editor', 'pass')).toBe(true)
    expect(validateSession(other)).not.toBeNull()
  })

  test('does not exist for a visitor', async () => {
    const response = await handlePasswordPut(request(change))

    expect(response.status).toBe(404)
    expect(await hasPassword('editor', 'pass')).toBe(true)
  })
})
