const fs = require('node:fs')
const path = require('node:path')
const listing = require('../../listing/claude.json')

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
