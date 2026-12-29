const PLURALS = new Intl.PluralRules('lt')

export function plural(count: number, one: string, few: string, other: string) {
  const rule = PLURALS.select(count)
  if (rule === 'one') return one
  return rule === 'few' ? few : other
}
