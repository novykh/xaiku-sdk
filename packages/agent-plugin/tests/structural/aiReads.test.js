const fs = require('node:fs')
const path = require('node:path')
const matter = require('gray-matter')

const ROOT = path.join(__dirname, '..', '..')
const REPO = path.join(ROOT, '..', '..')
const read = (...parts) => fs.readFileSync(path.join(...parts), 'utf8')
const guide = folder => read(ROOT, 'skills', folder, 'SKILL.md')
const section = (raw, heading) => raw.split(`## ${heading}`)[1].split('\n## ')[0]
const rows = text => text.split('\n').filter(line => line.startsWith('| '))

const skill = guide('reading-ai-reads')

// Every text a person or an assistant reads about AI reads.
const TEXTS = {
  'reading-ai-reads': skill,
  'plugin README': section(read(ROOT, 'README.md'), 'AI reads'),
  'package README': read(ROOT, 'claude-chat', 'README.md'),
  'docs page': read(REPO, 'packages', 'docs', 'docs', 'guides', 'ai-reads.mdx'),
}

describe('reading-ai-reads', () => {
  test('starts on the questions people ask', () => {
    const { description } = matter(skill).data
    expect(description).toMatch(/how AI models will describe their copy/)
    expect(description).toMatch(/price/)
    expect(description).toMatch(/before launch/)
    expect(description).toMatch(/after editing/)
  })

  test('calls the tool with the arguments the server takes', () => {
    expect(skill).toContain('`xaiku_machine_read_variants(orgId, experimentId, variantIds?)`')
    expect(skill).toContain('`xaiku_get_experiment(orgId, id)`')
  })

  // Reasons copied from notRunMessages in xaiku lib/generation/machineRead.js
  test.each([
    ['needs_variants', /xaiku_set_variant_control.*xaiku_approve_variant/],
    ['too_many_variants', /ask the user which to read.*`variantIds`/],
    ['needs_analysis', /xaiku_analyze_variant\(orgId, variantId\)/],
  ])('%s has a row that says what to do', (reason, action) => {
    const row = rows(section(skill, 'When it does not run')).find(line =>
      line.startsWith(`| \`${reason}\``)
    )
    expect(row).toBeDefined()
    expect(row).toMatch(action)
  })

  test('the version picker is the user, not the assistant', () => {
    const row = rows(skill).find(line => line.startsWith('| `too_many_variants`'))
    expect(row).toContain('Never choose for them')
  })

  test('the plan message is explained without urging', () => {
    const row = rows(skill).find(line =>
      line.includes('AI reads come with Starter. Nothing was read.')
    )
    expect(row).toMatch(/Say so once/)
    expect(row).toMatch(/Never urge/)
  })

  // The message of a failed run, copied from xaiku app/api/mcp/respond.js
  const RUN_FAILED =
    "The run didn't finish. Nothing was saved. Try again; if it keeps happening, see xaiku.com/support."

  test('a failed run saved nothing and is not run again without asking', () => {
    const row = rows(skill).find(line => line.includes(RUN_FAILED))
    expect(row).toMatch(/earlier saved run is still there/)
    expect(row).toMatch(/ask the user before running again/)
    expect(skill).not.toMatch(/may already be saved/)
  })

  test('a run that could not start is reported as nothing read', () => {
    expect(section(skill, 'When it does not run')).toMatch(/ends in "Nothing was read\."/)
  })

  test('stale versions are named before any of their counts are quoted', () => {
    const flow = section(skill, 'Flow')
    expect(flow).toMatch(/Check `stale` before quoting any count/)
    expect(flow).toMatch(/`changed`: say which versions were edited since the run/)
    expect(flow).toMatch(/Offer to read again before quoting them/)
    expect(flow).toMatch(/`unread`/)
    expect(flow).toMatch(/`removed`/)
    expect(flow.indexOf('Check `stale`')).toBeLessThan(flow.indexOf('Go version by version'))
  })

  test('the counts the tool gives are used, not worked out again', () => {
    const flow = section(skill, 'Flow')
    expect(flow).toMatch(/Lead with `misstatedReads`/)
    expect(flow).toMatch(/Each phrase in `lostPhrases`, with its `dropped`/)
    expect(skill).not.toMatch(/4 in 5|count each read once|get the labels from/)
    expect(skill).not.toMatch(/keyed by version id|carry no label/)
  })

  test('the number of reads comes from the tool and 10 is only an example', () => {
    expect(section(skill, 'Flow')).toMatch(/Never assume 10/)
    expect(
      rows(section(skill, 'Red flags')).some(l => /Say the `reads` the tool returned/.test(l))
    ).toBe(true)
    expect(skill).not.toMatch(/what a run gives today/)
  })

  test('each value of inControl says what it does not mean', () => {
    const table = rows(section(skill, 'Misreadings and the control'))
    const row = value => table.find(line => line.startsWith(`| \`${value}\``))
    expect(row('true')).toMatch(/Control has this too/)
    expect(row('true')).toMatch(/count from `control`/)
    expect(row('false')).toMatch(/Not seen in the control's 10 reads/)
    expect(row('false')).toMatch(/`control\.total`/)
    expect(row('false')).toMatch(/may be chance/)
    expect(row('null')).toMatch(/was not read/)
  })

  test('misreadings that could not be grouped are not reported as none', () => {
    expect(skill).toMatch(/`null` means the wrong ideas could not be grouped/)
    expect(skill).toMatch(/It does not mean there are none/)
  })

  test('a run is announced as replacing the saved reads and using an AI action', () => {
    const flow = section(skill, 'Flow')
    expect(flow).toMatch(/one AI action/)
    expect(flow).toMatch(/replaces the whole saved run/)
  })

  test('a misread phrase is fixed with the phrase tools and read again', () => {
    const next = section(skill, 'What to do next')
    expect(next).toContain('`editing-phrases`')
    expect(next).toMatch(/phraseIndex/)
    expect(next).toMatch(/run AI reads again/)
  })

  // The list the dashboard shows under "What this can't tell you", plus real traffic.
  test.each([
    /saw only the copy, not the page/,
    /API models, not the assistant apps/,
    /small sample\. Small gaps mean nothing/,
    /Run it again and the counts can change/,
    /The checker is a model too\. It can be wrong/,
    /checked against the copy, not against facts/,
    /A model grouped the misreadings\. It can group wrongly/,
    /not what people did\. Real traffic shows that/,
  ])('the limits list says %s', limit => {
    expect(section(skill, "What AI reads can't tell you")).toMatch(limit)
  })

  test.each([
    ['a percentage or score', /Never a percentage, a score, a grade or a rank/],
    ['AI visibility', /AI visibility.*\| No\./],
    ['a winner', /No version wins on AI reads/],
    ['what the assistant apps say', /never "AI says" or "assistants will say"/],
    ['the checker being right', /The checker is a model/],
    ['facts', /checked against the copy, not against facts/],
    ['the control', /At this size it may be chance/],
    ['the forecast', /The forecast is a prediction\. AI reads are what models said back/],
    ['copy for AI visitors', /Never suggest different copy for AI visitors or bots/],
    ['made-up reads', /Never make up a read or a count/],
  ])('the red flags rule out %s', (_name, rule) => {
    expect(rows(section(skill, 'Red flags')).some(line => rule.test(line))).toBe(true)
  })
})

describe('what is said about AI reads anywhere', () => {
  test.each(Object.entries(TEXTS))('%s gives counts of reads and no percentage', (_name, text) => {
    expect(text.match(/\d+(\.\d+)?\s?%|\bpercent\b/i)?.[0]).toBeUndefined()
    expect(text).toMatch(/\d+ of 10 reads/)
  })

  test.each(Object.entries(TEXTS))('%s uses the name people see', (_name, text) => {
    expect(text).toMatch(/AI reads/)
    const prose = text.replace(/`[^`]*`/g, '').replace(/"machine read"/g, '')
    expect(prose.match(/machine[- ]reads?/i)?.[0]).toBeUndefined()
  })

  test.each(['plugin README', 'docs page'])('%s carries the limits and one example', name => {
    const text = TEXTS[name]
    expect(text).toMatch(/API models, not the assistant apps/)
    expect(text).toMatch(/small sample/)
    expect(text).toMatch(/not against facts/)
    expect(text).toMatch(/no score, no percentage and no rank/i)
    expect(text.match(/^You:/gm)).toHaveLength(1)
    expect(text).toMatch(/An example, from a run where each \w+ got 10 reads:/)
    expect(text).toMatch(/replaces the(?: experiment's)? whole saved run/)
  })
})

describe('the other guides lead to reading-ai-reads', () => {
  const using = guide('using-xaiku')

  test('using-xaiku routes to it, lists it and forbids guessing a read', () => {
    expect(section(using, 'Routing (state-driven)')).toContain('-> "reading-ai-reads"')
    expect(rows(section(using, 'Skill map')).some(l => l.startsWith('| `reading-ai-reads`'))).toBe(
      true
    )
    const rule = rows(section(using, 'Inside a xaiku test')).find(l =>
      l.includes('reading-ai-reads')
    )
    expect(rule).toMatch(/xaiku_machine_read_variants/)
    expect(rule).toMatch(/never as a score/)
  })

  test('using-xaiku explains both answers of a run that did not happen', () => {
    const failures = rows(section(using, 'If a call fails'))
    expect(
      failures.find(l => l.includes('AI reads come with Starter. Nothing was read.'))
    ).toContain('reading-ai-reads')
    expect(failures.find(l => l.includes("The run didn't finish. Nothing was saved."))).toMatch(
      /Ask the user before running again/
    )
    expect(failures.find(l => l.includes('"machineRead":null'))).toContain('reading-ai-reads')
  })

  test('reading-the-forecast keeps the forecast and AI reads apart', () => {
    const row = rows(guide('reading-the-forecast')).find(l => l.includes('reading-ai-reads'))
    expect(row).toMatch(/Keep them apart/)
    expect(row).toMatch(/forecast is a prediction/)
    expect(row).toMatch(/what AI models said back/)
  })

  test.each(['editing-phrases', 'going-live'])('%s points to it', folder => {
    expect(guide(folder)).toContain('`reading-ai-reads`')
  })

  test('AI reads never block a launch', () => {
    expect(section(guide('going-live'), 'Before launch')).toMatch(/never blocks a launch/)
  })
})
