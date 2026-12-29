export const MIN_PASSWORD_LENGTH = 8

export function passwordProblem(password: string): string | null {
  return password.length < MIN_PASSWORD_LENGTH
    ? `Naują slaptažodį turi sudaryti bent ${MIN_PASSWORD_LENGTH} simboliai.`
    : null
}
