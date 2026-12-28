import { gunzipSync } from 'node:zlib'
import { test as base, expect } from '@playwright/test'
import { challenger, control, startStandIn } from '../standIn.js'

const isFromBrowser = request => !!request.headers.origin

// The built site and Chrome are real. Only the servers of xaiku, PostHog and Google are stand-ins.
const test = base.extend({
  // eslint-disable-next-line no-empty-pattern -- Playwright needs the braces
  xaiku: async ({}, use) => {
    const xaiku = {
      events: [],
      variants: [control, challenger],
      isDownForServer: false,
      serve: (controlWeight, challengerWeight) => {
        xaiku.variants = [
          { ...control, weight: controlWeight },
          { ...challenger, weight: challengerWeight },
        ]
      },
      recorded: name => xaiku.events.filter(({ eventName }) => eventName === name),
    }
    const server = await startStandIn({
      port: 4100,
      getVariants: () => xaiku.variants,
      onEvents: events => xaiku.events.push(...events),
      isDownFor: request => xaiku.isDownForServer && !isFromBrowser(request),
    })
    await use(xaiku)
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  },

  posthogEvents: [
    async ({ context }, use) => {
      const events = []
      await context.route('https://posthog.test/**', async route => {
        const body = route.request().postDataBuffer()
        if (body && new URL(route.request().url()).pathname === '/e/') {
          const isGzip = body[0] === 0x1f && body[1] === 0x8b
          events.push(...JSON.parse(isGzip ? gunzipSync(body) : body).batch)
        }
        await route.fulfill({ json: {}, headers: { 'Access-Control-Allow-Origin': '*' } })
      })
      await use(events)
    },
    { auto: true },
  ],

  page: async ({ page }, use) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => message.type() === 'error' && errors.push(message.text()))
    await page.route('https://www.googletagmanager.com/**', route =>
      route.fulfill({ contentType: 'text/javascript', body: '' })
    )
    await use(page)
    expect(errors).toEqual([])
  },
})

const headline = page => page.getByRole('heading', { level: 1 })

// The SDK sends what it holds every 5 seconds, so anything counted twice arrives together
const waitFor = (xaiku, name) =>
  expect.poll(() => xaiku.recorded(name).length, { timeout: 15_000 }).toBeGreaterThan(0)

// The SDK writes the cookie as soon as React has started on the page
const versionRemembered = page =>
  expect
    .poll(async () =>
      (await page.context().cookies()).some(({ name }) => name === 'xaiku_variants')
    )
    .toBe(true)

const order = async page => {
  await page.getByRole('button', { name: challenger.parts.cta }).click()
  await expect(headline(page)).toHaveText('Thank you!')
}

test('the page arrives with the version, and its view is counted once', async ({ page, xaiku }) => {
  xaiku.serve(0, 100)

  const response = await page.goto('/')

  expect(await response.text()).toContain(challenger.parts.headline)
  await expect(headline(page)).toHaveText(challenger.parts.headline)
  await waitFor(xaiku, 'impression')
  const views = xaiku.recorded('impression').filter(({ partId }) => !partId)
  expect(views.map(({ variantId }) => variantId)).toEqual([challenger.id])
})

test('a sale is counted once when the visitor clicks through', async ({ page, xaiku }) => {
  xaiku.serve(0, 100)
  await page.goto('/')
  await order(page)
  await waitFor(xaiku, 'conversion')
  expect(xaiku.recorded('conversion')).toEqual([
    expect.objectContaining({ variantId: challenger.id, value: 20 }),
  ])
})

test('a sale is counted once when the thank-you page is opened directly', async ({
  page,
  xaiku,
}) => {
  xaiku.serve(0, 100)
  await page.goto('/')
  await versionRemembered(page)
  xaiku.serve(100, 0)

  await page.goto('/thank-you?order=1001')
  await waitFor(xaiku, 'conversion')
  expect(xaiku.recorded('conversion')).toEqual([
    expect.objectContaining({ variantId: challenger.id, value: 20 }),
  ])
})

test('reloading the thank-you page does not count the sale again, a new order does', async ({
  page,
  xaiku,
}) => {
  xaiku.serve(0, 100)
  await page.goto('/')
  await order(page)
  await waitFor(xaiku, 'conversion')

  await page.reload()
  await page.goto(page.url())
  await page.goto('/')
  await order(page)

  await expect
    .poll(() => xaiku.recorded('conversion').length, { timeout: 15_000 })
    .toBeGreaterThan(1)
  expect(xaiku.recorded('conversion')).toHaveLength(2)
})

test('going back and forth counts no extra view or sale', async ({ page, xaiku }) => {
  xaiku.serve(0, 100)
  await page.goto('/')
  await order(page)
  for (let i = 0; i < 2; i++) {
    await page.goBack()
    await expect(headline(page)).toHaveText(challenger.parts.headline)
    await page.goForward()
    await expect(headline(page)).toHaveText('Thank you!')
  }
  // Leaving makes the SDK send what it still holds
  await page.goto('about:blank')

  await waitFor(xaiku, 'conversion')
  expect(xaiku.recorded('conversion')).toHaveLength(1)
  expect(xaiku.recorded('impression').filter(({ partId }) => !partId)).toHaveLength(1)
})

test('the thank-you page counts nothing without an order', async ({ page, xaiku }) => {
  xaiku.serve(0, 100)
  await page.goto('/thank-you')
  await versionRemembered(page)
  await page.goto('about:blank')

  await page.goto('/')
  await waitFor(xaiku, 'impression')
  expect(xaiku.recorded('conversion')).toEqual([])
  expect(xaiku.recorded('impression').filter(({ pathname }) => pathname === '/thank-you')).toEqual(
    []
  )
})

test('a returning visitor keeps their version when the server cannot reach xaiku', async ({
  page,
  xaiku,
}) => {
  xaiku.serve(0, 100)
  await page.goto('/')
  await versionRemembered(page)

  // New visitors now get the control
  xaiku.serve(100, 0)
  xaiku.isDownForServer = true
  const response = await page.goto('/')
  expect(await response.text()).not.toContain(challenger.parts.headline)
  await expect(headline(page)).toHaveText(challenger.parts.headline)

  xaiku.isDownForServer = false
  await page.goto('/')
  await expect(headline(page)).toHaveText(challenger.parts.headline)
})

test('visitors see the original copy when the experiment is not running', async ({
  page,
  xaiku,
}) => {
  xaiku.variants = []
  await page.goto('/')

  await expect(headline(page)).toHaveText('Coffee, delivered')
  await expect(page.getByRole('button', { name: 'Order now' })).toBeVisible()
})

test('PostHog and GA4 get the view and the sale, with the version', async ({
  page,
  xaiku,
  posthogEvents,
}) => {
  // PostHog ignores automated browsers
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false })
    Object.defineProperty(navigator, 'userAgent', {
      get: () => 'Mozilla/5.0 (X11; Linux x64) AppleWebKit/537.36 Chrome/150.0.0.0 Safari/537.36',
    })
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined })
  })
  xaiku.serve(0, 100)
  await page.goto('/')
  await order(page)

  const ga4Events = () =>
    page.evaluate(() =>
      window.dataLayer
        .map(entry => Array.from(entry))
        .filter(([command, name]) => command === 'event' && name.startsWith('xaiku_'))
        .map(([, name, { variant, value }]) => ({ name, variant, value }))
    )
  const fromPosthog = () =>
    posthogEvents
      .filter(({ event }) => event.startsWith('xaiku_'))
      .map(({ event, properties: { variant, value } }) => ({ name: event, variant, value }))

  const expected = [
    { name: 'xaiku_variant_shown', variant: '#1 (bbbbbb)', value: undefined },
    { name: 'xaiku_conversion', variant: '#1 (bbbbbb)', value: 20 },
  ]
  await expect.poll(ga4Events).toEqual(expected)
  await expect.poll(fromPosthog, { timeout: 10_000 }).toEqual(expected)
})
