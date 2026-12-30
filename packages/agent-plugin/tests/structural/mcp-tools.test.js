const fs = require('node:fs')
const path = require('node:path')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')

const EXPECTED_TOOLS = new Set(Object.keys(require('./contract.json').tools))

const TOOL_MENTION = /xaiku_[a-z_]+/g

// Cookie, browser storage and PostHog event names the SDK uses (packages/shared/src), not tools.
const NOT_TOOLS = new Set([
  'xaiku_test',
  'xaiku_variants',
  'xaiku__guid__',
  'xaiku_variant_shown',
  'xaiku_conversion',
])

const collectToolMentions = () => {
  const mentions = new Set()
  for (const folder of fs.readdirSync(SKILLS_DIR)) {
    const file = path.join(SKILLS_DIR, folder, 'SKILL.md')
    if (!fs.existsSync(file)) continue
    const text = fs.readFileSync(file, 'utf8')
    for (const m of text.matchAll(TOOL_MENTION)) if (!NOT_TOOLS.has(m[0])) mentions.add(m[0])
  }
  return mentions
}

describe('MCP tool cross-references', () => {
  test('every xaiku_* name mentioned in a skill exists in the expected tool list', () => {
    const mentioned = collectToolMentions()
    const unknown = [...mentioned].filter(t => !EXPECTED_TOOLS.has(t))
    expect(unknown).toEqual([])
  })
})
