const fs = require('node:fs')
const path = require('node:path')
const { refusals: REFUSALS, results: RESULTS } = require('./contract.json')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')
const NAMES = fs.readdirSync(SKILLS_DIR)
const guide = name => fs.readFileSync(path.join(SKILLS_DIR, name, 'SKILL.md'), 'utf8')
const section = (text, heading) => {
  const start = text.indexOf(`## ${heading}`)
  if (start === -1) throw new Error(`No section "${heading}"`)
  const next = text.indexOf('\n## ', start + 1)
  return text.slice(start, next === -1 ? undefined : next)
}
const lines = text => text.split('\n')
const firstCells = text =>
  lines(text).flatMap(line => line.match(/^\| `([a-z_A-Z]+)` \|/)?.slice(1) ?? [])
const lineWith = (text, words) => lines(text).find(line => line.includes(words))
const results = () => guide('reading-results')
const promotionRefusals = () => results().split('### Promoting the winner')[1].split('\n### ')[0]

const STATUSES = [
  'no_control',
  'waiting',
  'no_plan',
  'too_early',
  'getting_close',
  'winner',
  'no_clear_winner',
  'shares_changed',
  'more_conversions_than_views',
]
const NOTE_TYPES = [
  'shared_time',
  'sample_imbalance',
  'multiple_leaders',
  'trend_reversal',
]
const REASONS = ['control_has_no_conversions']
const NOT_COLLECTING = ['noConversions', 'noPageMeasures']
const RESULT_FIELDS = RESULTS.fields.result
const VERSION_FIELDS = RESULTS.fields.version
const PLAN_FIELDS = RESULTS.fields.plan

const listed = (text, start) =>
  lineWith(text, start)
    .match(/\{ ([^{}]*) \}/)[1]
    .split(', ')
    .map(field => field.replace('?', ''))

describe('the results guide names what xaiku_get_analytics returns', () => {
  test('the words below are the ones the server uses', () =>
    expect([...new Set([...STATUSES, ...NOTE_TYPES, ...REASONS, ...NOT_COLLECTING])].sort()).toEqual(
      RESULTS.words
    ))

  test('every field of the result, and no other', () =>
    expect(listed(results(), '- `xaiku_get_analytics(').sort()).toEqual([...RESULT_FIELDS].sort()))

  test('every field of a version', () =>
    expect(listed(results(), '- `perVariant[i]`').sort()).toEqual([...VERSION_FIELDS].sort()))

  test('every field of the plan', () => {
    const line = lineWith(results(), '- `verdict`')
    PLAN_FIELDS.forEach(field => expect(line).toContain(`\`${field}\``))
  })

  test('every verdict status has a row saying what to tell the user', () =>
    expect(firstCells(section(results(), 'The verdict')).sort()).toEqual([...STATUSES].sort()))

  test('every reason, note and missing signal has a row', () =>
    expect(firstCells(section(results(), 'Problems and notes')).sort()).toEqual(
      [...REASONS, ...NOTE_TYPES, ...NOT_COLLECTING].sort()
    ))
})

describe('saying who won', () => {
  const row = status => lineWith(section(results(), 'The verdict'), `| \`${status}\``)

  test('versions go by their labels', () => {
    NAMES.forEach(name =>
      expect({ name, hit: guide(name).match(/\bv[0-9]\b/)?.[0] }).toEqual({ name })
    )
    expect(results()).toMatch(/\| Control \|[^\n]*\n\| #1 \|/)
  })

  test('too early and finished without a winner are different answers', () => {
    expect(row('too_early')).toMatch(/not finished/)
    expect(row('no_clear_winner')).toMatch(/finished/)
    expect(row('no_clear_winner')).toMatch(/more data[^|]*rarely/i)
  })

  test('changed shares mean no winner, with the numbers shown and a fresh test offered', () => {
    expect(row('shares_changed')).toMatch(/can't name a winner/)
    expect(row('shares_changed')).toMatch(/show the numbers/i)
    expect(row('shares_changed')).toMatch(/new experiment/)
  })

  test('only the adjusted value is used, in plain words', () => {
    expect(results()).toMatch(/`adjustedPValue`[^\n]*how sure/i)
    expect(results()).toMatch(/not `pValue`/)
    expect(results()).toMatch(/Never fabricate a confidence figure/)
  })

  test('a version can be reliably worse, and that is said only once the plan is complete', () => {
    const line = lineWith(results(), 'reliably worse than Control')
    expect(line).toMatch(/`no_clear_winner`|plan is complete/)
    expect(line).toMatch(/`significant: true`/)
    expect(line).toMatch(/`deltaVsControl` below 0/)
  })

  test('Free has no verdict, and nothing is made up in its place', () => {
    const free = lineWith(section(results(), 'Plan-dependent fields'), '| Free |')
    expect(free).not.toMatch(/present/)
    expect(section(results(), 'The verdict')).toMatch(/On Free[^\n]*no verdict/)
  })

  test('added numbers get no time estimate', () =>
    expect(section(results(), 'When the user added the numbers')).toMatch(
      /no (time )?estimate|do not say how many weeks/i
    ))

  test('impossible numbers point at tracking, not at a version', () => {
    expect(row('more_conversions_than_views')).toMatch(/every view[^|]*each conversion once/)
    expect(promotionRefusals()).toMatch(/more conversions than views/)
  })

  test('noComparison is checked before any table or winner, on every plan', () => {
    const flow = section(results(), 'Flow')
    const step = lineWith(flow, '`noComparison` is there')
    expect(step).toMatch(/every plan/)
    expect(step).toMatch(/no version is ahead/)
    expect(step).toMatch(/without "vs Control"/)
    expect(flow.indexOf('`noComparison` is there')).toBeLessThan(flow.indexOf('| Version |'))
  })

  test('the assistant no longer checks by itself what xaiku now says', () =>
    expect(results()).not.toMatch(/If you know the shares were changed|compare the counts in/))
})

describe('versions that were not shown the whole time', () => {
  test('the results guide explains why the difference does not follow from the totals', () => {
    expect(results()).toMatch(/`comparedSince`[^\n]*rates move from week to week/)
    expect(results()).toMatch(/totals stay whole/)
  })

  test('adding a version to a running test says so first', () =>
    expect(guide('generating-variants')).toMatch(
      /running test[^\n]*compared[^\n]*only (from|since)/i
    ))
})

describe('the trend', () => {
  test('uses the running rate, which is what the page draws', () =>
    expect(section(results(), 'Charts')).toMatch(/`runningConversionRate`/))

  test('the page is described with its own chart names and plans', () => {
    const charts = section(results(), 'What the Analysis page shows')
    ;[
      'Performance by version',
      'Conversion rate by version',
      'Summary by version',
      'Performance over time',
      'Part performance',
      'Conversion rate over time',
      'Field Performance Matrix',
      'Content Flow Analysis',
      'How sure we are',
      'A/B Metrics Comparison',
      'Metric Uplift Comparison',
      'Projected Impact',
    ].forEach(name => expect(charts).toContain(name))
    expect(results()).not.toMatch(/sankey|heatmap|radar/i)
  })
})

describe('keeping one version', () => {
  const promoting = () => section(results(), 'When automatic traffic is on')

  test('with shares by hand the others are archived after a yes', () => {
    const line = lineWith(results(), 'set by hand, promoting is refused')
    expect(line).toMatch(/xaiku_archive_variant/)
    expect(line).toMatch(/after a yes/)
  })

  test('a stopped experiment goes live before the promotion', () =>
    expect(promoting()).toMatch(/not live[^\n]*refused/i))

  test('after a promotion the test is over, and stopping takes the winner off the site', () => {
    expect(results()).toMatch(/`promoted`[^\n]*test is over/)
    const stopping = section(guide('going-live'), 'Stopping a test')
    expect(stopping).toMatch(/promot[^\n]*site's own code[^\n]*first/i)
  })

  test('going live again continues the same results', () => {
    expect(guide('going-live')).toMatch(/live again[^\n]*same results[^\n]*new experiment/i)
    expect(guide('integrating-the-sdk')).toMatch(/live again[^\n]*same results/i)
  })
})

describe('new wording is a new version once there are results', () => {
  test.each(['editing-phrases', 'generating-variants', 'iterating-on-an-experiment'])(
    '%s says why and suggests a new version',
    name =>
      expect(guide(name)).toMatch(/old wording[^\n]*new version|new version[^\n]*old wording/i)
  )

  // An approved version refuses edits and suggestions, so the copy comes first.
  test('the version is copied first, also when it is approved', () => {
    const line = lineWith(
      section(guide('editing-phrases'), 'A version that has results'),
      'xaiku_create_variant'
    )
    expect(line).toMatch(/same text/)
    expect(line).toMatch(/approved version/)
    const tool = lineWith(guide('generating-variants'), '- `xaiku_create_variant(')
    expect(tool).toMatch(/asks for it or agrees/)
    expect(tool).toMatch(/copy of a version that already has results/)
  })

  test('the edit is still allowed', () =>
    expect(guide('editing-phrases')).toMatch(/still want[^\n]*save|save[^\n]*still want/i))
})

describe('shares by hand on a running test', () => {
  test.each(['generating-variants', 'reading-results'])(
    '%s says first that it costs the winner',
    name => {
      const line = lines(guide(name)).find(
        l => /winner/.test(l) && /shares/.test(l) && /before you change|first/i.test(l)
      )
      expect(line).toMatch(/no longer|can't/)
    }
  )

  test.each(['generating-variants', 'reading-results'])(
    '%s says when turning automatic traffic off keeps the winner',
    name => expect(guide(name)).toMatch(/haven't moved yet/)
  )

  // From the schemas in xaiku app/api/mcp/tools/variants.js.
  test('the tools that can cost the winner are named, with the yes they need', () => {
    const line = lineWith(guide('generating-variants'), 'take no `confirmLive`')
    expect(line).toContain('xaiku_set_variant_weight')
    expect(line).toContain('xaiku_set_automatic_traffic')
    expect(line).toMatch(/`confirmNoWinner: true`: do that only after the user agrees/)
    NAMES.forEach(name =>
      expect(guide(name)).not.toMatch(
        /xaiku_set_(variant_weight|automatic_traffic)\([^)]*confirmLive/
      )
    )
  })
})

describe('reading a report the user shares', () => {
  const reading = () => section(guide('publishing-manually'), 'Reading a report')

  test.each([
    ['decimals are added before rounding', /decimals[^\n]*round only[^\n]*total/i],
    ['the order of day and month is asked', /03\/04[^\n]*ask/i],
    ['overlapping dates are never added up', /overlap[^\n]*twice/i],
    ['link clicks and unique clicks are told apart', /link clicks[^\n]*unique/i],
    ['test sends stay out', /test send[^\n]*leave|leave out[^\n]*test send/i],
    ['an empty cell counts as 0', /empty cell[^\n]*0/i],
    ['number formats are converted', /1\.234,5[^\n]*1,234\.5/],
  ])('%s', (_name, pattern) => expect(reading()).toMatch(pattern))

  test('removing results is asked first, and correcting them is not removing', () => {
    const line = lineWith(
      section(guide('publishing-manually'), 'Adding results'),
      'confirmRemove: true'
    )
    expect(line).toMatch(/ask/i)
    expect(line).toMatch(/cannot be brought back/)
    expect(line).toMatch(/replace: true/)
  })
})

describe('following up', () => {
  test('a follow-up is a new experiment, and Free has room for one', () => {
    const text = guide('iterating-on-an-experiment')
    expect(text).toMatch(/follow-up is a new experiment/i)
    expect(text).toMatch(/Free[^\n]*1 experiment[^\n]*archiv/)
  })
})

test('using-xaiku has a row for a site that is not connected', () => {
  const message = REFUSALS.not_connected.split(' Ask the user')[0]
  const row = lineWith(section(guide('using-xaiku'), 'If a call fails'), message)
  expect(row).toMatch(/^\| `/)
})

test('refusals that say what to do are left to the guide of that task', () => {
  const failures = section(guide('using-xaiku'), 'If a call fails')
  expect(failures).toMatch(/ask the user before you retry with a `confirm…` or `replace` argument/)
  ;['reading-results', 'going-live', 'publishing-manually'].forEach(name =>
    expect(failures.split('\n| ')[0]).toContain(`\`${name}\``)
  )
  expect(promotionRefusals()).toMatch(/no suggested winner[^\n]*do not pick one yourself/)
  expect(promotionRefusals()).toMatch(/changed the suggested winner[^\n]*ask again/)
})

test('automatic traffic names a winner at 99% with a quarter of the planned views', () => {
  const text = section(results(), 'When automatic traffic is on')
  expect(text).toMatch(/99% chance to be best[^\n]*a quarter of the views[^\n]*100/)
  expect(text).not.toMatch(/9[5-8]%/)
  expect(text).toMatch(/added later[^\n]*since all versions were running together/)
})

test('weaker versions lose traffic gradually', () => {
  const text = section(results(), 'When automatic traffic is on')
  expect(text).toMatch(/still gets many visitors[^\n]*step by step[^\n]*200 conversions/)
})

test('automatic traffic waits while the numbers cannot be right', () =>
  expect(
    lineWith(
      section(results(), 'When automatic traffic is on'),
      'more conversions than views (`noComparison`)'
    )
  ).toMatch(/leaves the shares as they are and suggests no winner.*numbers add up/))

test('events are live ones by default', () =>
  expect(results()).toMatch(/`xaiku_list_events\(orgId, experimentId, test\?, from\?, to\?, limit\?\)`[^\n]*live/))

test('no guide shouts', () =>
  NAMES.forEach(name =>
    expect({ name, hit: guide(name).match(/\b(MUST|ALWAYS|IMPORTANT|CRITICAL)\b/)?.[0] }).toEqual({
      name,
    })
  ))

describe('likeness between versions is explained from what xaiku compared', () => {
  const comparing = () => section(guide('editing-phrases'), 'Comparing versions')

  test.each([
    ['what a test of one idea keeps and changes', /same offer, facts and action[^.]*feeling, the wording or the reason to care/],
    ['the user can ask for something else', /unless the user wants something else/i],
    ['facts come first', /before you say anything about how alike[^.]*`xaiku_check_variants`/i],
    ['two named versions', /`compare` with their two ids/],
    ['nothing invented', /never invent a reason or a percentage/i],
    ['whose words are whose', /your reading[^.]*say so/i],
    ['what stays', /what stays the same/i],
    ['what the result teaches', /which version won, not which change/],
    ['what xaiku does not compare', /words, feelings, numbers and question marks, not meaning/],
    ['other words for one thing', /"Start testing"[^.]*"Begin testing"/],
    ['a changed offer', /offer or a number/],
    ['only flagged near-copies', /near-copies only when xaiku flags them/i],
    ['never a blocker', /never blocks (going live|a launch)/i],
    ['no winner from likeness', /says nothing about which one will win/i],
  ])('%s', (_promise, words) => expect(comparing()).toMatch(words))

  test('one example answer keeps xaiku facts apart from the reading', () => {
    const example = lines(comparing()).filter(line => line.startsWith('>')).join('\n')
    expect(example).toMatch(/From xaiku/)
    expect(example).toMatch(/My reading/)
    expect(example).toMatch(/test/)
  })

  test.each(['using-xaiku', 'generating-variants', 'reading-the-forecast', 'reading-results'])(
    '%s points to it',
    name => expect(guide(name)).toMatch(/`editing-phrases`, "Comparing versions"/)
  )

  test('the warning and the rule say what a near-copy is now', () => {
    const row = lineWith(guide('configuring-the-experiment'), '| `variants_similar` |')
    expect(row).toMatch(/every field[^|]*similar feelings/)
    expect(row).toMatch(/`xaiku_check_variants`/)
    expect(row).toMatch(/never blocks/i)
    const rule = lineWith(guide('setting-writing-rules'), '| `uniqueness.threshold` |')
    expect(rule).toMatch(/default 0\.8/)
    expect(rule).toMatch(/every field/)
    expect(rule).toMatch(/different saved feelings/)
    expect(guide('editing-phrases')).not.toMatch(/gives no score/)
  })
})
