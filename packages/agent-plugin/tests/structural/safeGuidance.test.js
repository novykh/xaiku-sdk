const fs = require('node:fs')
const path = require('node:path')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')
const guide = name => fs.readFileSync(path.join(SKILLS_DIR, name, 'SKILL.md'), 'utf8')
const section = (text, heading) => {
  const start = text.indexOf(`## ${heading}`)
  const next = text.indexOf('\n## ', start + 1)
  return text.slice(start, next === -1 ? undefined : next)
}
const failureRows = () =>
  section(guide('using-xaiku'), 'If a call fails')
    .split('\n')
    .filter(line => line.startsWith('| '))

describe('a live experiment stays live unless the user agrees', () => {
  test.each([
    ['integrating-the-sdk', 'Flow'],
    ['integrating-the-sdk', 'Developer handoff'],
    ['publishing-manually', 'Flow'],
  ])('%s %s reads the integration before setting testing', (name, heading) => {
    const text = section(guide(name), heading)
    expect(text).toContain('xaiku_get_integration')
    expect(text).toMatch(/already live/)
    expect(text.indexOf('xaiku_get_integration')).toBeLessThan(text.indexOf('status: "testing"'))
  })
})

test('node alone is never sent round the connection check', () => {
  const text = guide('integrating-the-sdk')
  expect(text).toMatch(/With `node` alone, `xaiku_check_connection` never reports a connection/)
  expect(text).toMatch(/browser|React|Next\.js/)
})

describe('failures after a possible write are checked before any retry', () => {
  test('the may-already-be-saved message says to look first', () => {
    const row = failureRows().find(line => line.includes('the change may already be saved'))
    expect(row).toBeDefined()
    expect(row).toMatch(/xaiku_list_experiments|look/i)
    expect(row).toMatch(/AI run/)
  })

  test('the old generic error is treated as possibly saved for writes', () => {
    const row = failureRows().find(line => line.includes('`Internal error`'))
    expect(row).toMatch(/may already be saved|check/i)
  })
})

describe('each plan limit gets advice that can fix it', () => {
  const limitRow = word => failureRows().find(line => line.includes(word))

  test.each(['experiment', 'voice profile', 'API key pair', 'AI actions'])(
    'there is a row for the %s limit',
    word => expect(limitRow(`includes 1 ${word}`) ?? limitRow(word)).toBeDefined()
  )

  test('only the experiment and voice rows offer archiving', () => {
    expect(limitRow('API key pair')).not.toMatch(/offer to archive/i)
    expect(limitRow('AI actions')).not.toMatch(/offer to archive/i)
    expect(limitRow('voice profile')).toMatch(/archive a voice/i)
    expect(limitRow('voice profile')).not.toMatch(/archive an experiment/i)
  })

  test('no row matches every plan-includes message', () => {
    expect(failureRows().some(line => line.includes('(any "plan includes" text)'))).toBe(false)
  })
})

test('every guide that archives an experiment protects a live one', () => {
  ;['creating-an-experiment', 'using-xaiku'].forEach(name => {
    const lines = guide(name)
      .split('\n')
      .filter(line => line.includes('patch.archived: true') && /limit/i.test(line))
    expect({ name, count: lines.length }).not.toEqual({ name, count: 0 })
    lines.forEach(line =>
      expect({ name, line }).toEqual({ name, line: expect.stringMatching(/live/) })
    )
  })
})

test('the API key limit row sends the user to set a default key, not to the call that failed', () => {
  const row = failureRows().find(line => line.includes('API key pair'))
  expect(row).toMatch(/default/i)
  expect(row).not.toMatch(/xaiku_create_public_key` returns it/)
})

test('the AI action caution names only what uses AI actions', () => {
  const row = failureRows().find(line => line.includes('the change may already be saved'))
  expect(row).not.toMatch(/uses an AI action \(generating/)
})

test('no package text promises that xaiku tracks every winner', () => {
  const root = path.join(__dirname, '..', '..')
  const files = [
    ...fs.readdirSync(SKILLS_DIR).map(name => path.join(SKILLS_DIR, name, 'SKILL.md')),
    path.join(root, 'README.md'),
    path.join(root, 'claude-chat', 'README.md'),
    path.join(root, 'chatgpt', 'plugin.json'),
    path.join(root, 'listing', 'claude.json'),
  ]
  files.forEach(file =>
    expect({
      file,
      hit: fs.readFileSync(file, 'utf8').match(/tracks which (one )?wins/i)?.[0],
    }).toEqual({
      file,
      hit: undefined,
    })
  )
})

describe('a live experiment keeps its publishing method unless the user agrees', () => {
  test.each([
    ['integrating-the-sdk', 'Flow'],
    ['integrating-the-sdk', 'Developer handoff'],
    ['publishing-manually', 'Flow'],
  ])('%s %s never switches a live method unasked', (name, heading) => {
    const step = section(guide(name), heading)
      .split('\n')
      .find(line => line.includes('xaiku_get_integration'))
    expect(step).not.toMatch(/Pass only `method/)
    expect(step).toMatch(/do not change its status or its method/)
    expect(step).toMatch(/automatic traffic/)
    expect(step).toMatch(/confirmLive: true/)
  })

  test('the tool line says a live method change needs confirmLive', () => {
    const line = guide('integrating-the-sdk')
      .split('\n')
      .find(l => l.startsWith('- `xaiku_update_integration'))
    expect(line).toMatch(/method.*confirmLive|confirmLive.*method/)
  })
})

test('a create is retried only when a newest-first list proves it missing', () => {
  const row = failureRows().find(line => line.includes('the change may already be saved'))
  expect(row).toMatch(/newest first/)
  expect(row).toMatch(/100/)
  expect(row).toMatch(/xaiku dashboard/)
})

describe('Free plans continue without a voice', () => {
  const freeRow = () =>
    failureRows().find(line => line.includes('`Voice profiles start on Starter.`'))

  test('the Free voice message has its own row that keeps going without a voice', () => {
    const row = freeRow()
    expect(row).toBeDefined()
    expect(row).not.toMatch(/offer to archive|archive a voice|use an existing voice/i)
    expect(row).toMatch(/without a voice/)
    expect(row).toMatch(/patch\.toolkit/)
  })

  test('the voice limit row no longer covers the Free message', () => {
    const row = failureRows().find(line => line.includes('includes 1 voice profile'))
    expect(row).not.toContain('Voice profiles start on Starter.')
  })

  test.each(['setting-writing-rules', 'managing-voices'])(
    '%s says what to do when voices are not on the plan',
    name => {
      expect(guide(name)).toContain('Voice profiles start on Starter.')
      expect(guide(name)).toMatch(/patch\.toolkit/)
    }
  )
})
