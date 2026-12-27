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

const HOST_WORDS = [/claude code/i, /\/mcp\b/, /\bterminal\b/i, /\bclerk\b/i]

test.each(skills)('$folder names no single host app', ({ raw }) => {
  for (const word of HOST_WORDS) expect(raw).not.toMatch(word)
})

test('no guide urges an upgrade on a plan limit', () => {
  for (const { raw } of skills) expect(raw).not.toMatch(/upgrade in the dashboard/i)
  const using = skills.find(s => s.folder === 'using-xaiku').raw
  expect(using).toContain('plans are shown in the xaiku dashboard')
  expect(using).toContain('Never urge an upgrade')
})

test('connecting-to-xaiku covers a chat app with no xaiku tools yet', () => {
  const raw = skills.find(s => s.folder === 'connecting-to-xaiku').raw
  expect(raw).toContain('the app opens a sign-in window')
  expect(raw).toContain('No xaiku tools at all')
})

test('using-xaiku triggers and onboards by itself', () => {
  const { data, raw } = skills.find(s => s.folder === 'using-xaiku')
  expect(data.description).toMatch(/mentions xaiku/)
  ;['headline', 'ad', 'email'].forEach(word =>
    expect(data.description).toMatch(new RegExp(`\\b${word}\\b`, 'i'))
  )
  expect(raw).toContain('## First message')
  expect(raw).toContain('Do not say xaiku is connected until a xaiku tool has answered')
})

test('integrating-the-sdk ends in a developer handoff when there is no code project', () => {
  const raw = skills.find(s => s.folder === 'integrating-the-sdk').raw
  expect(raw).toContain('## Developer handoff')
  expect(raw).toMatch(/cannot open or edit the site's code/)
  expect(raw).toMatch(/xaiku_get_sdk_snippet/)
  const using = skills.find(s => s.folder === 'using-xaiku').raw
  expect(using).toMatch(/developer handoff/i)
})

describe('review findings', () => {
  const guide = folder => skills.find(s => s.folder === folder).raw
  const section = (raw, heading) => raw.split(`## ${heading}`)[1].split('\n## ')[0]

  test('no guide pushes plans, pricing or a checkout', () => {
    const ALLOWED = [
      'Upgrade to create more.',
      'Upgrade to keep going.',
      'Upgrade to Team for 5.',
      'Never urge an upgrade and never link to a checkout.',
      'suggest upgrading rather than calling the manual functions',
    ]
    for (const { folder, raw } of skills) {
      const ours = ALLOWED.reduce((text, allowed) => text.split(allowed).join(''), raw)
      expect({ folder, hit: ours.match(/upgrad|pricing|checkout/i)?.[0] }).toEqual({
        folder,
        hit: undefined,
      })
    }
  })

  test('connecting-to-xaiku uses a sign-in tool when the app offers one', () => {
    const raw = guide('connecting-to-xaiku')
    expect(raw).toContain('sign-in or authenticate tool')
    expect(raw).not.toMatch(/No `xaiku_\*` tool/)
  })

  test('developer handoff asks where the win happens and keeps failures with the developer', () => {
    const handoff = section(guide('integrating-the-sdk'), 'Developer handoff')
    expect(handoff).toMatch(/where a \*\*win\*\* happens/)
    expect(handoff).toMatch(/another device or another site/)
    expect(handoff).toMatch(/follow-up message for the developer/)
    expect(handoff).not.toMatch(/continue at step 6/)
    expect(handoff).not.toMatch(/<user/)
  })

  test('first message does not re-ask what the user already said', () => {
    const first = section(guide('using-xaiku'), 'First message')
    expect(first).toMatch(/has not already said what they want to test/)
  })
  test('when the user asks for something a bigger plan includes, the guides name the plan without urging', () => {
    const results = guide('reading-results')
    expect(results).toMatch(/name the plan in `availableFrom` that includes it/)
    expect(results).toMatch(/Do not bring up plans unprompted/)
    const using = guide('using-xaiku')
    expect(using).toMatch(/say that a bigger plan allows more/)
    expect(using).toContain('Never urge an upgrade and never link to a checkout.')
  })
  test('shortened descriptions keep the words people use', () => {
    const description = folder => skills.find(s => s.folder === folder).data.description
    for (const word of ['significant', 'traffic shares', 'trend', 'promote the winner'])
      expect(description('reading-results')).toContain(word)
    for (const word of ['workspace', 'org', 'organization'])
      expect(description('selecting-an-organization')).toMatch(new RegExp(`\\b${word}\\b`))
  })
})

test('using-xaiku explains the two failure messages xaiku now returns', () => {
  const raw = skills.find(s => s.folder === 'using-xaiku').raw
  expect(raw).toContain('xaiku is briefly unavailable')
  expect(raw).toContain('see xaiku.com/support')
  expect(raw).not.toContain('| `Internal error` |')
})

test('using-xaiku starts for testing copy, not for plain polishing', () => {
  const { data, raw } = skills.find(s => s.folder === 'using-xaiku')
  expect(data.description).toMatch(/test or compare/i)
  expect(data.description).not.toMatch(/improve/i)
  expect(raw).toMatch(/Plain proofreading or rewording with no test in sight is not xaiku work/)
})

describe('xaiku starts only when the user clearly wants it', () => {
  const description = folder => skills.find(s => s.folder === folder).data.description

  test.each(skills)('$folder names xaiku or a copy test in its description', ({ data }) => {
    expect(data.description).toMatch(/xaiku|marketing copy|copy test/)
  })

  test.each([
    ['using-xaiku', /Not for writing or editing copy with no test/],
    ['creating-an-experiment', /Not for writing copy with no test/],
    ['connecting-to-xaiku', /Not for signing in to anything else/],
    ['going-live', /Not for shipping code/],
    ['configuring-the-experiment', /Not for other statistics questions/],
    ['setting-writing-rules', /Not for other writing/],
    ['reading-results', /Not for software tests/],
    ['iterating-on-an-experiment', /Not for software tests/],
  ])('%s says what it is not for', (folder, limit) => {
    expect(description(folder)).toMatch(limit)
  })

  test('using-xaiku stays out when the wording is unclear, and never shouts', () => {
    const { raw } = skills.find(s => s.folder === 'using-xaiku')
    expect(raw).toContain('## When to start')
    expect(raw).toMatch(/If you are not sure, do not start/)
    expect(raw).not.toMatch(/EXTREMELY|\bMUST\b/)
    expect(raw).not.toMatch(/make it better/)
  })
})
