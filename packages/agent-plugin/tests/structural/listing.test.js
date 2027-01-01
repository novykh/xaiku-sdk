const fs = require('node:fs')
const path = require('node:path')
const matter = require('gray-matter')
const listing = require('../../listing/claude.json')
const chatgpt = require('../../chatgpt/plugin.json').extensions['com.openai']

test('claude listing fits the directory limits', () => {
  expect(listing.name).toBe('xaiku')
  expect(listing.name.length).toBeLessThanOrEqual(100)
  expect(listing.oneLiner.length).toBeLessThanOrEqual(200)
  expect(listing.description.length).toBeLessThanOrEqual(2000)
  expect(listing.categories.length).toBeGreaterThanOrEqual(1)
  expect(listing.categories.length).toBeLessThanOrEqual(5)
  expect(listing.prompts.length).toBeGreaterThanOrEqual(3)
  expect(listing.documentationUrl).toBe('https://xaiku.com/assistants')
  expect(listing.supportUrl).toBe('https://xaiku.com/support')
  expect(listing.privacyUrl).toBe('https://xaiku.com/privacy-policy')
  expect(listing.supportContact).toBe('halo@xaiku.com')
  expect(fs.existsSync(path.join(__dirname, '../..', listing.iconPath))).toBe(true)
})

test('listing copy never pitches a plan', () => {
  expect(JSON.stringify(listing)).not.toMatch(/upgrad|pricing|checkout/i)
})

describe('listing claims match what xaiku can measure', () => {
  const text = [listing.oneLiner, listing.description].join('\n')

  test('forecasts are estimates that come after approving versions', () => {
    expect(text).toMatch(/forecast/i)
    expect(text).toMatch(/estimate/i)
    expect(text).toMatch(/approve/i)
  })

  test('measured winners are only promised for tests on a website or app', () => {
    expect(listing.oneLiner).not.toMatch(/which one wins/i)
    expect(text).toMatch(/website or app/i)
    expect(text).toMatch(/ads and emails you publish yourself/i)
  })

  test('no prompt says a baseline is kept or saved', () => {
    listing.prompts.forEach(({ whatHappens }) => expect(whatHappens).not.toMatch(/keeps|saves/i))
  })
})

describe('both store listings say what xaiku does today', () => {
  const copies = [
    ['claude', listing.description],
    ['chatgpt', chatgpt.interface.longDescription],
  ]

  test.each(copies)('%s names when a winner is suggested', (_store, text) => {
    expect(text).toMatch(/99% chance/)
    expect(text).toMatch(/enough views/i)
    expect(text).not.toMatch(/clearly ahead/i)
  })

  test.each(copies)('%s says results can be typed or come from a CSV', (_store, text) => {
    expect(text).toMatch(/type/i)
    expect(text).toMatch(/CSV/)
    expect(text).toMatch(/does not connect to ad or email tools/i)
  })

  test.each(copies)('%s says results can go to PostHog and GA4', (_store, text) => {
    expect(text).toMatch(/your own PostHog or Google Analytics 4/)
  })

  test.each(copies)('%s offers no trial and promises nothing planned', (_store, text) => {
    expect(text).not.toMatch(/\btrials?\b|coming soon|\bplanned\b|\bwill soon\b/i)
  })

  test('claude says the free plan does not run out', () => {
    expect(listing.description).toMatch(/free plan has no end date/i)
    expect(listing.prerequisites).toMatch(/one experiment/i)
  })
})

// OpenAI's plugin guidelines 1.3: "Do not advertise pricing, subscriptions, free trials, discounts, or promotions."
test('chatgpt listing and release notes advertise no price or plan', () => {
  const text = JSON.stringify([chatgpt.interface, chatgpt.publication])
  expect(text).not.toMatch(/\bfree\b|pricing|subscri|discount|upgrad|checkout|[$€]\d/i)
})

test('chatgpt listing fits the final submission limits', () => {
  const ui = chatgpt.interface
  expect(ui.longDescription.length).toBeLessThanOrEqual(4000)
  expect(ui.developerName.length).toBeLessThanOrEqual(80)
  ;[ui.websiteURL, ui.supportURL, ui.privacyPolicyURL, ui.termsOfServiceURL].forEach(url => {
    expect(url).toMatch(/^https:\/\//)
    expect(url.length).toBeLessThanOrEqual(1024)
  })
})

test('every guide fits the limits OpenAI checks on upload', () => {
  const skills = path.join(__dirname, '../../skills')
  fs.readdirSync(skills).forEach(name => {
    expect(`xaiku:${name}`.length).toBeLessThanOrEqual(64)
    const { description } = matter(
      fs.readFileSync(path.join(skills, name, 'SKILL.md'), 'utf8')
    ).data
    expect(description.length).toBeLessThanOrEqual(1024)
  })
})

describe('both READMEs explain updating and results', () => {
  const read = file => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8')

  test.each(['README.md', 'claude-chat/README.md'])('%s', file => {
    const text = read(file)
    expect(text).toMatch(/^## Update the plugin$/m)
    expect(text).toMatch(/Check for updates/)
    expect(text).toMatch(/99% chance/)
    expect(text).toMatch(/PostHog or Google Analytics 4/)
    expect(text).toMatch(/CSV/)
  })
})
