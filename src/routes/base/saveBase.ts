import {hasRole} from 'src/routes/common/pageHelpers.ts'
import {renderNotFound} from 'src/routes/common/renderReact.tsx'
import {baseProblems, parseBaseDraft} from './baseDraft.ts'
import {createBase} from './createBase.ts'

function rejected(errors: string[]): Response {
  return Response.json({errors}, {status: 400})
}

export async function handleBasePost(req: Request): Promise<Response> {
  if (!(await hasRole('admin')(req))) return renderNotFound()

  const draft = parseBaseDraft(await req.json().catch(() => null))
  if (!draft) return rejected(['Neteisingi duomenys.'])

  const problems = baseProblems(draft)
  if (problems.length) return rejected(problems)

  return Response.json({id: createBase(draft)}, {status: 201})
}
