// Loads every built entry point in plain Node, the way a customer's server does, with no bundler.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)
const packages = ['shared', 'core', 'browser', 'react', 'node', 'nextjs']

const load = async (cwd, kind, entry) => {
  const source =
    kind === 'import'
      ? `console.log(JSON.stringify(Object.keys(await import('${entry}')).filter(k => k !== 'module.exports').sort()))`
      : `console.log(JSON.stringify(Object.keys(require('${entry}')).sort()))`
  const args = kind === 'import' ? ['--input-type=module', '-e', source] : ['-e', source]

  try {
    return { names: (await run(process.execPath, args, { cwd })).stdout.trim() }
  } catch (error) {
    const reason = error.stderr.split('\n').find(line => line.includes('Error'))
    return { problem: `${kind} ${entry}: ${reason}` }
  }
}

const checkEntry = async (cwd, entry) => {
  const [esm, cjs] = await Promise.all([load(cwd, 'import', entry), load(cwd, 'require', entry)])
  const problems = [esm.problem, cjs.problem].filter(Boolean)
  if (!problems.length && esm.names !== cjs.names)
    problems.push(`${entry}: import gives ${esm.names}, require gives ${cjs.names}`)
  return problems
}

const checkTypes = dist =>
  readdirSync(dist, { recursive: true })
    .filter(file => file.endsWith('.d.ts'))
    .filter(file => /['"]~\//.test(readFileSync(join(dist, file), 'utf8')))
    .map(file => `${join(dist, file)}: imports from "~/", which only resolves in this repo`)

// Next.js with webpack refuses this combination in an ES module
const checkClientFiles = dist =>
  readdirSync(dist, { recursive: true })
    .filter(file => file.endsWith('.js'))
    .filter(file => {
      const source = readFileSync(join(dist, file), 'utf8')
      return /^\s*['"]use client['"]/.test(source) && /^export \* from/m.test(source)
    })
    .map(file => `${join(dist, file)}: "use client" files must name their exports, not "export *"`)

const problems = await Promise.all(
  packages.map(async folder => {
    const cwd = join('packages', folder)
    const { name, exports } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'))
    const entries = Object.keys(exports)
      .filter(path => exports[path].import && !path.includes('*'))
      .map(path => name + path.slice(1))

    const loaded = await Promise.all(entries.map(entry => checkEntry(cwd, entry)))
    return [
      ...loaded.flat(),
      ...checkTypes(join(cwd, 'dist')),
      ...checkClientFiles(join(cwd, 'dist/es6')),
    ]
  })
).then(all => all.flat())

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

console.log(`All ${packages.length} packages load with import and require.`)
