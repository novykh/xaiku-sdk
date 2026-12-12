const fs = require('node:fs')
const path = require('node:path')
const matter = require('gray-matter')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')

const skills = fs
  .readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => {
    const raw = fs.readFileSync(path.join(SKILLS_DIR, d.name, 'SKILL.md'), 'utf8')
    const { data, content } = matter(raw)
    return { folder: d.name, data, content, raw }
  })

test.each(skills)('$folder description is 200 characters or fewer', ({ data }) => {
  expect(data.description.length).toBeLessThanOrEqual(200)
})

test.each(skills)('$folder fits the 64-character plugin:skill limit', ({ data }) => {
  expect(`xaiku:${data.name}`.length).toBeLessThanOrEqual(64)
})

test.each(skills)('$folder frontmatter has only name and description', ({ data }) => {
  expect(Object.keys(data).sort()).toEqual(['description', 'name'])
})
