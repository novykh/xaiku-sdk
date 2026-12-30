const fs = require('node:fs')
const path = require('node:path')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')
const guide = name => fs.readFileSync(path.join(SKILLS_DIR, name, 'SKILL.md'), 'utf8')
const section = (text, heading) => {
  const start = text.indexOf(`## ${heading}`)
  const next = text.indexOf('\n## ', start + 1)
  return text.slice(start, next === -1 ? undefined : next)
}
const flowSteps = text =>
  Object.fromEntries(
    section(text, 'Flow')
      .split(/\n(?=\d+\. )/)
      .slice(1)
      .map(step => [step.match(/^\d+/)[0], step.replace(/^\d+\. /, '')])
  )
// What a reader of the section ends up with, following its pointers to a Flow step.
const followed = (text, heading) => {
  if (heading === 'Flow') return section(text, heading)
  const steps = flowSteps(text)
  return section(text, heading).replace(/Flow step (\d+) \([^)]*\)/g, (_, number) => steps[number])
}
const failureRows = () =>
  section(guide('using-xaiku'), 'If a call fails')
    .split('\n')
    .filter(line => line.startsWith('| '))

describe('setup saves only the method, so the dashboard keeps showing the setup code', () => {
  test.each([
    ['integrating-the-sdk', 'Flow', 'sdk'],
    ['integrating-the-sdk', 'Developer handoff', 'sdk'],
    ['publishing-manually', 'Flow', 'manual'],
  ])('%s %s reads the integration first, then saves the method alone', (name, heading, method) => {
    const step = followed(guide(name), heading)
      .split('\n')
      .find(line => line.includes('xaiku_get_integration'))
    expect(step).toMatch(/already live/)
    expect(step).toContain(`only \`method: "${method}"\``)
    expect(step.indexOf('xaiku_get_integration')).toBeLessThan(step.indexOf('only `method'))
  })

  test.each(fs.readdirSync(SKILLS_DIR))('%s never sets the status to testing', name =>
    expect(guide(name)).not.toMatch(/`status: "testing"`|back in testing/)
  )
})

describe('going live on a site xaiku has not heard from', () => {
  const sdk = () => guide('integrating-the-sdk')
  const flowStep = number =>
    section(sdk(), 'Flow')
      .split('\n')
      .find(line => line.startsWith(`${number}. `))

  test("says visitors see the site's own copy, and asks before confirming", () => {
    expect(flowStep(8)).toMatch(/visitors see the copy in the site's own code/)
    expect(flowStep(8)).toMatch(/ask[^.]*confirmNotConnected: true/)
  })

  test('visitors see the versions only when the install is confirmed', () => {
    const closing = section(sdk(), 'Flow').split(/\n(?=9\. )/)[1]
    expect(closing).toMatch(/install is confirmed[^\n]*Visitors now see your versions/)
    expect(closing).toMatch(/not confirmed[^\n]*the copy in your site's own code/)
  })

  test('the refusal has a row in the failure table', () => {
    const row = failureRows().find(line => line.includes("xaiku hasn't heard from this experiment"))
    expect(row).toMatch(/integrating-the-sdk/)
    expect(row).toMatch(/confirmNotConnected: true/)
  })
})

describe('a test visit', () => {
  test.each(['Flow', 'Developer handoff'])('%s also says how to leave test mode', heading => {
    const text = section(guide('integrating-the-sdk'), heading)
    expect(text).toContain("localStorage.setItem('xaiku_test', 'true')")
    expect(text).toContain("localStorage.removeItem('xaiku_test')")
    expect(text).toMatch(/private window/)
    expect(text).toMatch(/control is one of the versions/i)
  })

  test("an assistant's own visit is looked for in automatedViews", () => {
    expect(guide('integrating-the-sdk')).toMatch(/automated browser[^\n]*`automatedViews`, not/)
  })
})

test('the Next.js proxy code lives in the snippet only', () => {
  const text = guide('integrating-the-sdk')
  expect(text).not.toContain('NextResponse')
  expect(text).not.toMatch(/one addition|one exception|Before Next\.js 16/)
  expect(text).toMatch(/Suspense[^\n]*only for a site with `cacheComponents`/)
  expect(text).toMatch(/`warnings`/)
})

describe('stopping a test', () => {
  const stopping = () => section(guide('going-live'), 'Stopping a test')

  test('asks first, then sets pending', () => {
    expect(stopping().search(/\bask\b/i)).toBeGreaterThan(-1)
    expect(stopping().search(/\bask\b/i)).toBeLessThan(stopping().indexOf('confirmLive: true'))
    expect(stopping()).toContain('status: "pending"')
  })

  test('says what happens to the copy and the results in both kinds of test', () => {
    expect(stopping()).toMatch(/SDK[^\n]*copy in the site's own code[^\n]*results stay/i)
    expect(stopping()).toMatch(/by hand[^\n]*stays where[^\n]*results stay/i)
  })

  test('using-xaiku leads there', () =>
    expect(guide('using-xaiku')).toMatch(/stop[^\n]*`going-live`, "Stopping a test"/i))
})

test('weights are explained as relative wherever they are set', () => {
  fs.readdirSync(SKILLS_DIR)
    .filter(name => guide(name).includes('xaiku_set_variant_weight'))
    .filter(name => name !== 'using-xaiku')
    .forEach(name =>
      expect({ name, text: guide(name) }).toEqual({
        name,
        text: expect.stringMatching(/relative[\s\S]*67%[\s\S]*`shares`/),
      })
    )
})

test('node alone is never sent round the connection check', () => {
  const text = guide('integrating-the-sdk')
  expect(text).toMatch(/only `node`, do not call `xaiku_check_connection` at all/)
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
    const step = followed(guide(name), heading)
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

describe('after a change that may be saved, only proof of absence allows a retry', () => {
  const row = () => failureRows().find(line => line.includes('the change may already be saved'))

  test('a new experiment is retried only when the list says it is complete', () => {
    expect(row()).toMatch(/without `limit`/)
    expect(row()).toMatch(/`more` is false/)
    expect(row()).not.toMatch(/returns 100/)
  })

  test('each kind of change gets its own way to check', () => {
    expect(row()).toMatch(/xaiku_list_variants/)
    expect(row()).toMatch(/xaiku_list_voices/)
    expect(row()).toMatch(/settings change/i)
    expect(row()).toMatch(/AI run/)
  })

  test('an older server error never leads to repeating a change', () => {
    const old = failureRows().find(line => line.includes('`Internal error`'))
    expect(old).toMatch(/never repeat a change/i)
    expect(old).not.toMatch(/check before retrying/)
  })
})

describe('plans without voices keep their writing rules on the experiment', () => {
  const rules = () => guide('setting-writing-rules')

  test('no line forbids or resets the experiment toolkit without naming the voice case', () => {
    rules()
      .split('\n')
      .filter(line => /toolkit/.test(line) && /experiment/.test(line))
      .filter(line =>
        /being removed|reset those settings|^\| "I'll set a `toolkit` on the experiment"/.test(line)
      )
      .forEach(line =>
        expect({ line }).toEqual({
          line: expect.stringMatching(/no voices|has a voice|uses a voice/),
        })
      )
  })

  test('the experiment path skips the voice-only steps and edits by read, merge, write', () => {
    const flow = section(rules(), 'Flow')
    expect(flow).toMatch(/skip steps 4 to 6/i)
    expect(flow).toMatch(/xaiku_get_experiment/)
    expect(flow).toMatch(/patch\.toolkit/)
  })
})

describe('a win on a later page is counted once', () => {
  const sdk = guide('integrating-the-sdk')

  test.each(['Flow', 'Developer handoff'])(
    "%s uses the confirmation page code with the site's own order number",
    heading => {
      const text = section(sdk, heading)
      expect(text).toMatch(/later page[^\n]*`records\.confirmationPage`/)
      expect(text).toMatch(
        /`goalId`[^\n]*order or sign-up number|order or sign-up number as `goalId`/
      )
    }
  )

  test('it names the versions the code needs, and warns against a random number', () => {
    const flow = section(sdk, 'Flow')
    expect(flow).toMatch(/`records\.confirmationPage` needs [^\n]*1\.5\.4[^\n]*1\.3\.1/)
    expect(flow).toMatch(/Never make up a random one/)
  })
})

describe('a new install is confirmed only on enough evidence', () => {
  const sdk = () => guide('integrating-the-sdk')
  const FLOWS = ['Flow', 'Developer handoff']
  // The numbered steps of a section, keyed by their number.
  const steps = heading =>
    Object.fromEntries(
      section(sdk(), heading)
        .split(/\n(?=\d+\. )/)
        .slice(1)
        .map(step => [Number(step.match(/^\d+/)[0]), step])
    )
  const stepWith = (heading, pattern) =>
    Number(Object.entries(steps(heading)).find(([, text]) => pattern.test(text))?.[0])

  test.each(FLOWS)('%s notes the view count before anyone is asked to load the page', heading => {
    const baseline = stepWith(heading, /note its `views`/)
    const visit = stepWith(heading, /controlled test visit/)
    const compare = stepWith(heading, /call `xaiku_check_connection` again/i)
    expect(baseline).toBeGreaterThan(0)
    expect(baseline).toBeLessThan(visit)
    expect(visit).toBeLessThanOrEqual(compare)
    Object.entries(steps(heading))
      .filter(([number]) => Number(number) < baseline)
      .forEach(([, text]) => expect(text).not.toMatch(/reload|open the page|load the page/i))
  })

  test.each(FLOWS)('%s treats a rise in views as supporting evidence, not proof', heading => {
    const text = followed(sdk(), heading)
    expect(text).toMatch(/supporting evidence/)
    expect(text).toMatch(/another install|someone else/)
    expect(text).toMatch(/inconclusive/)
    expect(text).not.toMatch(/the new install sent them|the developer's install sent views/)
  })

  test.each(FLOWS)('%s confirms only when every piece of evidence is there', heading => {
    const text = followed(sdk(), heading)
    expect(text).toMatch(/Confirm the install only when all of these hold/)
    expect(text).toMatch(/showed one of the versions/)
    expect(text).toMatch(/no one else|nobody else/i)
    expect(text).toMatch(/not live/)
  })

  test.each(FLOWS)('%s never recommends going live on an inconclusive check', heading => {
    const text = followed(sdk(), heading)
    expect(text).toMatch(/do not recommend going live/i)
    expect(text).toMatch(/never say the (new )?install is verified/i)
  })

  test.each(FLOWS)('%s skips the connection check when only the Node SDK is used', heading => {
    const text = section(sdk(), heading)
    expect(text).toMatch(/only `node`[^.]*do not call `xaiku_check_connection`/i)
    expect(text).not.toMatch(/never reports a connection/)
  })

  test.each(FLOWS)('%s leaves a live experiment and its method as they are', heading => {
    const text = followed(sdk(), heading)
    expect(text).toMatch(/already live, do not change its status or its method/)
  })

  // The baseline can be days older than the visit, so other test traffic counts for the whole span.
  test.each(FLOWS)(
    '%s rules out other test traffic since the baseline, not only during the visit',
    heading => {
      const text = followed(sdk(), heading)
      expect(text).toMatch(/since you noted `views`/)
      expect(text).not.toMatch(/during that visit/)
    }
  )

  test.each(FLOWS)('%s says a live experiment cannot be checked this way at all', heading => {
    expect(followed(sdk(), heading)).toMatch(/already live[^.]*cannot be told apart/)
  })

  test('the "Live." confirmation is given only once the experiment is live', () => {
    expect(steps('Flow')[9]).toMatch(/^9\. Once the experiment is live, confirm/)
  })

  test('the red flags do not demand a connection check the flow forbids', () => {
    const flags = section(sdk(), 'Red flags')
    expect(flags).not.toMatch(/Skip the connection check/)
    expect(flags).toMatch(/`views` went up, so the install works/)
  })

  test('an experiment that is already live is never sent to go live again', () => {
    expect(section(sdk(), 'Flow')).toMatch(/already live, do not call `xaiku_go_live`/)
  })

  test('connected alone never leads to going live', () => {
    expect(sdk()).not.toMatch(/When it says `connected: true`, flip to `live`/)
    expect(sdk()).not.toMatch(/`connected: true`: ask the user whether to go live/)
  })

  test('every step another part of the guide points to says what the pointer expects', () => {
    const flow = steps('Flow')
    const pointers = [
      ...sdk().matchAll(/Flow steps? (\d+)(?: (?:and|to) (\d+))?[^.|]*?\(([^)]+)\)/g),
    ]
    expect(pointers.length).toBeGreaterThan(3)
    pointers.forEach(([, from, to, topic]) => {
      const text = [from, to]
        .filter(Boolean)
        .map(n => flow[Number(n)])
        .join(' ')
      topic.split(', ').forEach(word => expect(text.toLowerCase()).toContain(word.toLowerCase()))
    })
    expect(sdk()).not.toMatch(/Flow steps? \d+(?![^.|]*\()/)
  })

  test('the tool line says connected includes earlier installs, with the contract unchanged', () => {
    const line = sdk()
      .split('\n')
      .find(l => l.startsWith('- `xaiku_check_connection'))
    expect(line).toMatch(/^- `xaiku_check_connection\(orgId, experimentId\)`/)
    expect(line).toMatch(/earlier install/)
    expect(line).not.toMatch(/since|checkedAt/)
  })
})

describe('results the user adds for ads and emails', () => {
  const adding = () => section(guide('publishing-manually'), 'Adding results')
  const reading = () => section(guide('reading-results'), 'When the user added the numbers')

  test('the numbers come from the user, never from an estimate', () => {
    expect(adding()).toMatch(/never estimate/i)
    expect(adding()).toMatch(/delivered.*unique clicks/i)
    expect(adding()).toMatch(/same (two numbers|pair) for every version/i)
  })

  test('saved results are replaced only after the user agrees', () => {
    const line = adding()
      .split('\n')
      .find(l => l.includes('replace: true'))
    expect(line).toMatch(/ask/i)
    expect(adding()).toMatch(/total so far/i)
  })

  test('people are not counted twice and the later send to everyone else stays out', () => {
    expect(guide('publishing-manually')).toMatch(/unique counts and reach can't be added up/i)
    expect(adding()).toMatch(/everyone else/i)
  })

  test('added numbers are never called people only, and a pause does not touch them', () => {
    expect(reading()).toMatch(/never say.*"people only"/i)
    expect(reading()).toMatch(/paused/)
    expect(reading()).toMatch(/`xaiku_promote_winner` is refused/)
  })

  test("no package text says results must be compared in the user's own tool", () => {
    const root = path.join(__dirname, '..', '..')
    const files = [
      ...fs.readdirSync(SKILLS_DIR).map(name => path.join(SKILLS_DIR, name, 'SKILL.md')),
      path.join(root, 'README.md'),
      path.join(root, 'claude-chat', 'README.md'),
      path.join(root, 'chatgpt', 'plugin.json'),
      path.join(root, 'listing', 'claude.json'),
    ]
    const old = /compare (the )?(results|versions) in (your|their) own|cannot import/i
    files.forEach(file =>
      expect({ file, hit: fs.readFileSync(file, 'utf8').match(old)?.[0] }).toEqual({
        file,
        hit: undefined,
      })
    )
  })
})

describe('a blocked launch has a way forward', () => {
  const configuring = () => guide('configuring-the-experiment')

  test.each([
    ['no_control', 'xaiku_set_variant_control'],
    ['no_approved_variants', 'xaiku_approve_variant'],
  ])('%s says which tool clears it, and asks the user first', (code, tool) => {
    const step = section(configuring(), 'Flow')
      .split('\n')
      .find(line => line.includes(`\`${code}\``))
    expect(step).toContain(tool)
    expect(step).toMatch(/ask/i)
  })

  test('the guide can be entered without an approved version', () => {
    expect(section(configuring(), 'Preconditions')).not.toMatch(/approved/)
  })
})

describe('planning a test in the numbers the results will use', () => {
  const configuring = () => guide('configuring-the-experiment')

  test('a test that takes too long needs a bigger lift, never a smaller one', () => {
    expect(configuring()).not.toMatch(/lower (the )?MDE/i)
    expect(configuring()).toMatch(/smaller lift makes (the|a) test longer/i)
    expect(configuring()).toMatch(/bigger lift/)
  })

  // From calcRequiredSamplePerVariant and calcExperimentDuration in xaiku helpers/sampleSize.js.
  test('the example durations are the ones xaiku works out', () => {
    expect(configuring()).toMatch(/10,000 visitors a week and 5%[^*]*7 weeks[^*]*10%/)
    expect(configuring()).toMatch(/5% lift takes 64 weeks, 10% takes 17 and 20% takes 5/)
  })

  test("the user's own guess is fine, the assistant's is not", () => {
    expect(configuring()).toMatch(/rough guess/)
    expect(configuring()).toMatch(/never (invent|guess)/i)
    expect(configuring()).toMatch(/per delivered email/)
    expect(configuring()).toMatch(/per impression/)
  })

  test('without a rate the test can run, but nobody is named the winner', () =>
    expect(configuring()).toMatch(/who is ahead[^.]*cannot name a winner/))

  test('a one-off send is compared with the sample, not with weeks', () =>
    expect(configuring()).toMatch(/one-off send[^\n]*stats\.totalSampleNeeded/i))
})

describe('versions published by hand can be matched to their numbers later', () => {
  const flow = () => section(guide('publishing-manually'), 'Flow')

  test('every block carries the label, and the user names their ads the same way', () => {
    expect(flow()).toMatch(/Control, #1, #2/)
    expect(flow()).toMatch(/same names/)
    expect(guide('publishing-manually')).not.toMatch(/reference table/)
  })

  test('the split is done in their own tool', () => {
    expect(flow()).toMatch(/xaiku cannot split traffic/)
    expect(flow()).toMatch(/own A\/B test/)
  })
})

describe('a missing smallest lift is explained and never filled in unasked', () => {
  const configuring = () => guide('configuring-the-experiment')
  const line = start =>
    configuring()
      .split('\n')
      .find(l => l.startsWith(start))

  test('the warning has a row saying what is lost', () => {
    const row = line('| `no_smallest_lift` |')
    expect(row).toMatch(/warning/)
    expect(row).toMatch(/how long/)
    expect(row).toMatch(/automatic[^|]*winner/i)
  })

  test('20% is a suggestion, saved only on agreement, and blocks nothing', () => {
    const row = line('| `mde` |')
    expect(row).toMatch(/20% \(0\.2\)/)
    expect(row).toMatch(/only (if|when) they agree/i)
    expect(row).toMatch(/blocks nothing/)
    expect(configuring()).not.toMatch(/default to 0\.1/i)
  })

  test('the flow asks for it even though readiness stays at 100%', () =>
    expect(line('2. ')).toMatch(/no_smallest_lift/))
})

describe('the rate and the traffic are counted the way each channel counts', () => {
  const configuring = () => guide('configuring-the-experiment')

  test.each([
    ['Ads', /not (by|per) clicks?/],
    ['Social', /per impression/],
    ['SMS', /unique clicks per delivered text/],
    ['Push', /taps per delivered notification/],
    ['App', /weekly visitors to the screen/],
  ])('%s', (channel, definition) => {
    const row = configuring()
      .split('\n')
      .find(l => l.startsWith(`- **${channel}`))
    expect(row).toMatch(definition)
  })

  test('traffic counts all versions together', () =>
    expect(configuring()).toMatch(/all versions together\./))

  test('a click that is the win is recorded with the conversion code', () =>
    expect(guide('integrating-the-sdk')).toMatch(
      /`records\.click`[^\n]*not count as wins[^\n]*`records\.conversion`/
    ))
})

test('the limit for website text leaves the room xaiku itself leaves', () => {
  const text = guide('creating-an-experiment')
  expect(text).toMatch(
    /Website or app text \|[^|]*plus 20%[^|]*plus 15 characters when that is more/
  )
  expect(text).toMatch(/40-character headline[^\n]*maxLength: 55/)
})

// One line per promise to the user, so rewording a guide cannot quietly drop it.
describe('the guides keep asking, and keep to what the server does', () => {
  test.each([
    ['managing-voices', 'archiving a voice', /xaiku_archive_voice\([^\n]*ask the user first/],
    [
      'configuring-the-experiment',
      'restoring a live experiment',
      /restoring shows it to visitors: do it only after the user confirms/,
    ],
    ['reading-results', 'promoting', /After they agree, call `xaiku_promote_winner`/],
    [
      'reading-results',
      'restoring versions',
      /need approving again, except the control, which visitors see again at once/,
    ],
    ['editing-phrases', 'live copy', /On a live experiment, ask before changing anything/],
    ['generating-variants', 'a new control', /ask first and pass `confirmLive: true` after a yes/],
    ['generating-variants', 'the total', /With 3 there and 3 more wanted, save 6\./],
    ['reading-results', 'being ahead', /clearly ahead of Control so far\. It is not a winner/],
    ['configuring-the-experiment', 'an impossible rate', /`baselineRate` of 1 or more is refused/],
    ['reading-results', 'partial rows', /older rows were left out, so never add them up/],
    ['reading-ai-reads', 'the cap', /up to 5 in one run/],
    [
      'setting-writing-rules',
      'a shared voice',
      /say how many experiments use it \(`experimentCount` in `xaiku_list_voices`\)/,
    ],
    [
      'publishing-manually',
      'numbers that stay',
      /except the numbers of versions no longer in the test/,
    ],
  ])('%s: %s', (name, _promise, words) => expect(guide(name)).toMatch(words))
})
