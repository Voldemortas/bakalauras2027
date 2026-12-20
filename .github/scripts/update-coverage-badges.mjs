import {appendFileSync, readFileSync} from 'fs'

const text = readFileSync(0, 'utf8')
const line = text.split('\n').find((line) => line.includes('All files'))
if (!line) {
  console.error('Could not find "All files" coverage row')
  process.exit(1)
}

const parts = line.split('|').map((part) => part.trim())
const functions = Number(parts[1])
const lines = Number(parts[2])

function color(value) {
  if (value >= 90) return 'brightgreen'
  if (value >= 80) return 'green'
  if (value >= 70) return 'yellowgreen'
  if (value >= 60) return 'yellow'
  return 'red'
}

const output = [
  `lines=${lines.toFixed(2)}%`,
  `lines_color=${color(lines)}`,
  `functions=${functions.toFixed(2)}%`,
  `functions_color=${color(functions)}`,
].join('\n')

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, output + '\n')
}

console.log(output)
