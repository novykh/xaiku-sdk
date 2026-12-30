const fs = require('node:fs')
const path = require('node:path')
// Made by xaiku from its own server: pnpm mcp-contract.
const { tools: SERVER_PARAMS } = require('./contract.json')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')

const readSkills = () =>
  fs
    .readdirSync(SKILLS_DIR)
    .filter(folder => fs.existsSync(path.join(SKILLS_DIR, folder, 'SKILL.md')))
    .map(folder => ({
      folder,
      text: fs.readFileSync(path.join(SKILLS_DIR, folder, 'SKILL.md'), 'utf8'),
    }))

const SIGNATURE = /(xaiku_[a-z_]+)\(([^()]*)\)/g

const collectSignatureProblems = () => {
  const problems = []
  for (const { folder, text } of readSkills()) {
    for (const [, tool, rawArgs] of text.matchAll(SIGNATURE)) {
      const known = SERVER_PARAMS[tool]
      if (!known) continue
      const args = rawArgs
        .split(',')
        .map(arg => arg.trim().replace(/\[\]$/, '').replace(/\?$/, ''))
        .filter(Boolean)
      for (const arg of args) {
        if (!known.includes(arg)) problems.push(`${folder}: ${tool}(${rawArgs}) has "${arg}"`)
      }
    }
  }
  return problems
}

describe('tool call signatures in skills', () => {
  test('every argument name is one the server tool really takes', () => {
    expect(collectSignatureProblems()).toEqual([])
  })

  test('every server tool is named in at least one skill', () => {
    const all = readSkills()
      .map(s => s.text)
      .join('\n')
    const unplaced = Object.keys(SERVER_PARAMS).filter(tool => !all.includes(`${tool}`))
    expect(unplaced).toEqual([])
  })

  test('no skill says xaiku fetches results from an ad or email tool, or that they cannot be added', () => {
    const all = readSkills()
      .map(s => s.text)
      .join('\n')
    expect(all).not.toMatch(
      /import them|uploaded via CSV|cannot import numbers|has no results for it/i
    )
    expect(all).toMatch(/xaiku does not connect to ad or email tools/)
  })
})
