const fs = require('node:fs')
const path = require('node:path')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')

const skillNames = new Set(
  fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name)
)

// Skill names are the only hyphenated words the guides put in backticks or in the routing graph.
const SKILL_NAME_RE = /[`"]([a-z]+(?:-[a-z]+)+)[`"]/g
const NOT_SKILLS = new Set(['your-public-key'])

const collectReferencedSkills = body => {
  const refs = new Set()
  for (const m of body.matchAll(SKILL_NAME_RE)) {
    if (!NOT_SKILLS.has(m[1])) refs.add(m[1])
  }
  return refs
}

describe('skill cross-references', () => {
  test.each([...skillNames])('%s references only real skills', folder => {
    const body = fs.readFileSync(path.join(SKILLS_DIR, folder, 'SKILL.md'), 'utf8')
    const unknown = [...collectReferencedSkills(body)].filter(ref => !skillNames.has(ref))
    expect(unknown).toEqual([])
  })
})
