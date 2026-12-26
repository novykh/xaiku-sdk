// Runs in a package folder after its build. Node loads dist/es6 only when every import names a file,
// and TypeScript cannot follow "~/" outside this repo.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

const localImport = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])(~\/|\.\.?\/)([^'"]+)\2/g

const findFile = path =>
  ['', '.js', '/index.js'].find(
    end =>
      path.endsWith('.js') === (end === '') &&
      (existsSync(path + end) || existsSync((path + end).replace(/\.js$/, '.d.ts')))
  )

const nameFiles = root => {
  const files = readdirSync(root, { recursive: true })
    .filter(file => /(\.js|\.d\.ts)$/.test(file))
    .filter(file => root.endsWith('es6') || !file.startsWith('es6'))

  for (const file of files) {
    const path = join(root, file)
    const source = readFileSync(path, 'utf8')
    const finished = source.replace(localImport, (_, keyword, quote, start, rest) => {
      const target = start === '~/' ? join(root, rest) : join(dirname(path), start, rest)
      const end = findFile(target)
      if (end === undefined) throw new Error(`${path} imports ${start}${rest}, which has no file`)

      const specifier = relative(dirname(path), target + end)
      return `${keyword}${quote}${specifier.startsWith('.') ? '' : './'}${specifier}${quote}`
    })
    if (finished !== source) writeFileSync(path, finished)
  }
}

nameFiles('dist')
nameFiles('dist/es6')
writeFileSync('dist/es6/package.json', '{ "type": "module" }\n')
