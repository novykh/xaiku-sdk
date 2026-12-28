const fs = require('node:fs')
const path = require('node:path')

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills')
const names = fs.readdirSync(SKILLS_DIR)
const guide = name => fs.readFileSync(path.join(SKILLS_DIR, name, 'SKILL.md'), 'utf8')
const section = (name, heading) => {
  const [, rest] = guide(name).split(`\n## ${heading}\n`)
  expect({ name, heading, found: rest !== undefined }).toEqual({ name, heading, found: true })
  return rest.split('\n## ')[0]
}

describe('copy is saved only with its phrases and feelings', () => {
  test.each(names)('%s never sends newly saved text to a second analysis step', name => {
    guide(name)
      .split('\n')
      .filter(line => line.includes('xaiku_analyze_variant'))
      .forEach(line => expect(line).not.toMatch(/xaiku_(create_variant|set_field_text)/))
  })

  test("the assistant's own drafts are not saved as versions", () => {
    const row = section('using-xaiku', 'Inside a xaiku test')
      .split('\n')
      .find(line => line.includes('I can write better variants myself'))
    expect(row).toMatch(/never save/i)
    expect(row).toContain('xaiku_create_variant')
  })

  test('a part with no phrases or feelings is repaired, never filled in by the assistant', () => {
    const repair = section('editing-phrases', 'Missing phrases or feelings')
    expect(repair).toContain('xaiku_analyze_variant(orgId, variantId, changedField?)')
    expect(repair).toMatch(/before/i)
    expect(repair).toMatch(/fails/)
    expect(repair).toMatch(/never make up/i)
  })
})

describe('versions are shown so the user sees what they can change', () => {
  const showing = () => section('using-xaiku', 'Showing versions')

  test('full copy comes first, then phrases and feelings, then example requests', () => {
    const order = [/full copy first/i, /phrases and feelings/i, /close with/i].map(step =>
      showing().search(step)
    )
    expect(order).not.toContain(-1)
    expect(order).toEqual([...order].sort((a, b) => a - b))
  })

  test('the examples come from the real copy and change every time', () => {
    expect(showing()).toMatch(/2-3 example requests/)
    expect(showing()).toMatch(/different each time/)
    expect(showing()).toMatch(/shapes, not lines to repeat/)
  })

  test('generating-variants says how to show versions without another guide open', () => {
    const show = section('generating-variants', 'Show the versions')
    expect(show).toMatch(/full copy/i)
    expect(show).toMatch(/feels:/)
    expect(show).toMatch(/2-3 example requests/)
  })

  test('questions about changing a version lead to editing-phrases', () => {
    expect(section('generating-variants', 'Next likely skill')).toMatch(
      /asks what they can change.*open `editing-phrases` first/
    )
    ;['what can I change', 'something feels off', 'too salesy', 'warmer'].forEach(words =>
      expect(guide('editing-phrases').split('\n')[2]).toContain(words)
    )
  })

  test('"feels off" is answered from the saved phrases and feelings', () => {
    const finding = section('editing-phrases', 'When something feels off')
    expect(finding).toContain('xaiku_list_variants')
    expect(finding).toMatch(/phrase by phrase/)
  })
})

describe('feelings are adjusted as in the app', () => {
  // The words the app's More, Less and Different buttons send (xaiku components/variant/emotionPanel.js).
  test.each(['more', 'less', 'not'])('the guide says to send "%s <feeling>"', word =>
    expect(guide('editing-phrases')).toContain(`\`${word} <feeling>\``)
  )
})

test('a whole line can get suggestions, and a picked one is saved as xaiku wrote it', () => {
  const text = guide('editing-phrases')
  expect(text).toContain(
    '`xaiku_generate_phrase_alternatives(orgId, variantId, attr, phraseIndex?, query?)`'
  )
  const line = text.split('\n').find(l => l.startsWith('**A whole line feels wrong.**'))
  expect(line).toMatch(/without `phraseIndex`/)
  expect(line).toMatch(/xaiku_set_field_text.*`normalize: false`/)
})

test('a feeling word is a feeling change, not a request for other wordings', () => {
  const row = tool =>
    guide('editing-phrases')
      .split('\n')
      .find(line => line.startsWith('| "') && line.includes(tool))
  expect(row('xaiku_adjust_emotion')).toMatch(/too salesy.*warmer/i)
  expect(row('xaiku_generate_phrase_alternatives')).not.toMatch(/salesy/)
})

describe('one change across versions', () => {
  test('leaves the control as it is unless the user names it', () => {
    expect(bulk()).toMatch(/control[^\n]*unless the user names it/)
  })

  const bulk = () => section('editing-phrases', 'Changing many versions at once')

  test('is previewed and agreed before it is applied', () => {
    const steps = [/`preview: true`/, /before and after/, /\bask\b/i, /without `preview`/].map(
      step => bulk().search(step)
    )
    expect(steps).not.toContain(-1)
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
  })

  test.each([
    'change_case',
    'clean_up',
    'apply_replace_rules',
    'apply_writing_rules',
    'find_replace',
    'add_text',
  ])('covers %s', action => expect(bulk()).toContain(`\`${action}\``))
})

describe('requests for one batch', () => {
  test('go in direction, never in notes', () => {
    expect(section('generating-variants', 'Tools')).toMatch(/`direction`[^\n]*never in `notes`/)
  })

  test('replacing versions asks first', () => {
    const line = section('generating-variants', 'Tools')
      .split('\n')
      .find(l => l.startsWith('- `xaiku_regenerate_variants('))
    expect(line).toMatch(/ask first/i)
  })
})

describe('character limits', () => {
  const limits = () => section('creating-an-experiment', 'Character limits')

  test('hard limits are told apart from advice', () => {
    const row = where =>
      limits()
        .split('\n')
        .find(line => line.startsWith(`| ${where}`))
    expect(row('Google search ad')).toMatch(/30.*90.*15.*Hard/)
    expect(row('X post')).toMatch(/280.*Hard/)
    expect(row('Meta feed ad')).toMatch(/27.*150.*Advice/)
    expect(row('Button')).toMatch(/20/)
    expect(row('Email, push')).toMatch(/never invent/i)
  })

  test('no example sets a limit for an email subject', () => {
    expect(guide('creating-an-experiment')).not.toMatch(/id: 'subject'[^}]*maxLength/)
  })
})

test('a new experiment comes with a link in the form the other guides use', () => {
  const link = 'https://xaiku.com/dashboard/{slug}/experiments/{experimentId}'
  expect(section('creating-an-experiment', 'Flow')).toContain(link)
  expect(guide('reading-results')).toContain(link)
})

describe('who is speaking', () => {
  const rules = () => guide('setting-writing-rules')

  test.each(['i', 'we', 'third', 'none'])('the guide lists the value "%s"', value =>
    expect(section('setting-writing-rules', 'The rules that change the writing')).toContain(
      `| \`'${value}'\` |`
    )
  )

  test("the default is 'we', and person is not a switch", () => {
    expect(rules()).toMatch(/default is `'we'`/)
    expect(rules()).not.toMatch(/person: (true|false)|\| `person` \|/)
  })

  test.each(names)('%s has no old switch count and no "I" default', name => {
    expect(guide(name)).not.toMatch(/\b(7|seven) (style )?switches/i)
    expect(guide(name)).not.toMatch(/first person \("I"\)|write as "I"|and as "I"/)
  })
})

describe('version numbers', () => {
  test.each(names)('%s never says a number moves', name =>
    expect(guide(name)).not.toMatch(/renumber/i)
  )

  test('a number is kept for good and an archived version is named', () => {
    const talking = section('using-xaiku', 'Talking to the user')
    expect(talking).toMatch(/keeps its number/)
    expect(talking).toContain('Archived #2')
  })

  test('AI reads do not say an archived version has no label', () =>
    expect(guide('reading-ai-reads')).not.toMatch(/archived[^.\n]*has no `label`/))
})

describe('where the test stands comes from the tool result', () => {
  const standing = () => section('using-xaiku', 'Where the test stands')

  test.each(['control', 'approved', 'shown', 'live', 'canForecast', 'next'])(
    'using-xaiku explains `%s`',
    field => expect(standing()).toContain(`\`${field}\``)
  )

  test.each([
    'generating-variants',
    'reading-the-forecast',
    'going-live',
    'editing-phrases',
    'creating-an-experiment',
  ])('%s reads it', name => expect(guide(name)).toMatch(/`test(\.\w+)?`/))

  test('a forecast is offered only when it can run', () => {
    ;['generating-variants', 'editing-phrases', 'reading-the-forecast'].forEach(name =>
      expect({ name, text: guide(name) }).toEqual({
        name,
        text: expect.stringContaining('`test.canForecast`'),
      })
    )
  })

  test('the current copy in notes is not called the control', () => {
    const row = guide('creating-an-experiment')
      .split('\n')
      .find(line => line.startsWith('| `notes` |'))
    expect(row).toMatch(/does not make it the control/)
    expect(row).not.toMatch(/becomes the control/)
  })
})

describe('liking is a shortlist', () => {
  const liking = () =>
    section('generating-variants', 'Approving, control and archive')
      .split('\n')
      .filter(line => /like|shortlist/i.test(line))
      .join('\n')

  test('it is told apart from approving, with a question only when unclear', () => {
    expect(liking()).toContain('xaiku_like_variant(orgId, id, liked, confirmLive?)')
    expect(liking()).toMatch(/visitors see nothing new/i)
    expect(liking()).toMatch(/only (if|when)[^.]*unclear/i)
  })

  test('unliking an approved version says the approval goes too', () =>
    expect(liking()).toMatch(/`liked: false`[^.]*approval/))
})
