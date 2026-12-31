import React from 'react'
import { renderToString } from 'react-dom/server'
import { cookies } from 'next/headers'
import nextPackage from 'next/package.json'
import { DynamicServerError } from 'next/dist/client/components/hooks-server-context'
import { Text } from '@xaiku/react'
import { errorInvalidKeyMessage, errorMissingKeyMessage } from '@xaiku/shared'
import XaikuProvider from './provider'
import makeSdk from './makeSdk'

jest.mock('next/headers', () => ({ cookies: jest.fn() }))

const experiments = {
  e1: [
    { id: 'v1', weight: 5, control: true, parts: { headline: 'Control headline' } },
    { id: 'v2', weight: 5, parts: { headline: 'Second headline' } },
    { id: 'v3', weight: 5, parts: { headline: 'Third headline' } },
  ],
}

const guidA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const guidB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

const headlines = experiments.e1.map(variant => variant.parts.headline)

const requestWith = jar =>
  cookies.mockResolvedValue({ get: name => (name in jar ? { value: jar[name] } : undefined) })

const visitWith = async (jar, options) => {
  requestWith(jar)
  const element = await XaikuProvider({
    pkey: 'pk_test_123',
    ...options,
    children: (
      <Text experimentId="e1" id="headline">
        <h1>Original headline</h1>
      </Text>
    ),
  })

  return { props: { ...element.props, children: undefined }, html: renderToString(element) }
}

const selectedCookie = id => ({ xaiku_variants: encodeURIComponent(JSON.stringify({ e1: id })) })

const other = [{ id: 'w1', weight: 5, control: true, parts: { headline: 'Other headline' } }]

describe('server XaikuProvider', () => {
  let running

  // Answers like xaiku: every running experiment, or only the ones the page asked for
  beforeEach(() => {
    running = experiments
    jest.spyOn(global, 'fetch').mockImplementation(async (_url, { headers }) => {
      const asked = headers['X-experiment-ids'].split(',').filter(Boolean)
      const served = Object.entries(running).filter(([id]) => !asked.length || asked.includes(id))
      return new Response(JSON.stringify({ experiments: Object.fromEntries(served) }))
    })
  })

  it('renders the assigned variant into the HTML', async () => {
    const { html, props } = await visitWith(selectedCookie('v2'))

    expect(props.variants.e1.selected.id).toBe('v2')
    expect(html).toBe(
      '<h1 data-xaiku-experimentid="e1" data-xaiku-partid="headline">Second headline</h1>'
    )
  })

  it('hands the browser the selected variant and the control, not the other variants', async () => {
    const { props } = await visitWith(selectedCookie('v2'))
    const serialized = JSON.stringify(props)

    expect(serialized).toContain('Second headline')
    expect(serialized).toContain('Control headline')
    expect(serialized).not.toContain('Third headline')
    expect(props.experiments).toBeUndefined()
    expect(props.skipExperiments).toBe(true)
  })

  // No variants cookie here: the guid alone decides, and these two guids hash to different variants
  it('two requests in one process each get their own guid and the variant it hashes to', async () => {
    const first = await visitWith({ __xaiku__guid__: guidA })
    const second = await visitWith({ __xaiku__guid__: guidB })

    expect(first.props.guid).toBe(guidA)
    expect(first.props.variants.e1.selected.id).toBe('v2')
    expect(first.html).toContain('Second headline')
    expect(second.props.guid).toBe(guidB)
    expect(second.props.variants.e1.selected.id).toBe('v1')
    expect(second.html).toContain('Control headline')
  })

  it('a server makeSdk call in the same request selects the variant the provider renders', async () => {
    const byGuid = await visitWith({ __xaiku__guid__: guidA })
    const sdkByGuid = await makeSdk({ pkey: 'pk_test_123' })
    await sdkByGuid.getExperiments()

    expect(sdkByGuid.guid).toBe(guidA)
    expect(sdkByGuid.getVariantId('e1')).toBe(byGuid.props.variants.e1.selected.id)

    const byCookie = await visitWith({ __xaiku__guid__: guidA, ...selectedCookie('v3') })
    const sdkByCookie = await makeSdk({ pkey: 'pk_test_123' })
    await sdkByCookie.getExperiments()

    expect(byCookie.html).toContain('Third headline')
    expect(sdkByCookie.getVariantId('e1')).toBe('v3')
  })

  it('hands the integrations to the browser', async () => {
    const { props } = await visitWith({}, { integrations: { posthog: true } })

    expect(props.integrations).toEqual({ posthog: true })
  })

  it('an explicit guid wins over the cookie', async () => {
    requestWith({ __xaiku__guid__: guidA })

    const sdk = await makeSdk({ pkey: 'pk_test_123', guid: guidB })

    expect(sdk.guid).toBe(guidB)
  })

  // The provider reads its own cookies and nothing about who is asking: no user agent, no bot signal.
  // A crawler that keeps no cookies is one more new visitor on every request.
  it('a visitor without cookies gets a variant bucketed from a new guid on every request', async () => {
    const visits = []
    for (let i = 0; i < 40; i++) visits.push(await visitWith({}))

    expect(new Set(visits.map(visit => visit.props.guid)).size).toBe(40)
    expect(visits.every(visit => headlines.some(headline => visit.html.includes(headline)))).toBe(
      true
    )
    expect(new Set(visits.map(visit => visit.props.variants.e1.selected.id)).size).toBeGreaterThan(
      1
    )
  })

  it('lets the browser fetch for itself when the server could not', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    jest.spyOn(console, 'log').mockImplementation(() => {})
    global.fetch.mockImplementation(async () => {
      throw new Error('down')
    })

    const { html, props } = await visitWith(selectedCookie('v2'))

    expect(html).toContain('Original headline')
    expect(props.skipExperiments).toBe(false)
    expect(props.selectedVariantIds).toEqual({ e1: 'v2' })
    // An empty set would replace the variant the browser already keeps for this visitor.
    expect(props.variants).toBeUndefined()
  })

  describe('a page that names its experiments', () => {
    const cookie = {
      xaiku_variants: encodeURIComponent(JSON.stringify({ e1: 'v2', e2: 'w1' })),
    }

    beforeEach(() => {
      running = { ...experiments, e2: other }
    })

    it.each([[['e1']], ['e1']])('gets the copy of no other experiment, asked as %j', async ids => {
      const { html, props } = await visitWith(cookie, { experimentIds: ids })

      expect(html).toContain('Second headline')
      expect(Object.keys(props.variants)).toEqual(['e1'])
      expect(JSON.stringify(props)).not.toContain('Other headline')
    })

    it('keeps the versions of the other experiments in the cookie', async () => {
      const { props } = await visitWith(cookie, { experimentIds: ['e1'] })

      expect(props.selectedVariantIds).toMatchObject({ e2: 'w1' })
    })

    it('can name them on the SDK it passes', async () => {
      requestWith(cookie)
      const sdk = await makeSdk({ pkey: 'pk_test_123', experimentIds: ['e1'] })
      const { props } = await visitWith(cookie, { sdk })

      expect(Object.keys(props.variants)).toEqual(['e1'])
      expect(props.experimentIds).toEqual(['e1'])
    })

    it('gets every running experiment when it names none', async () => {
      const { props } = await visitWith(cookie)

      expect(Object.keys(props.variants)).toEqual(['e1', 'e2'])
      expect(props.selectedVariantIds).toBeUndefined()
    })
  })

  it('tells the browser that no experiment is running, and lets it check', async () => {
    running = {}
    const { html, props } = await visitWith(selectedCookie('v2'))

    expect(html).toContain('Original headline')
    expect(props.variants).toEqual({})
    expect(props.skipExperiments).toBe(false)
  })

  it.each([
    ['missing', undefined, errorMissingKeyMessage],
    ['malformed', 'my-key', errorInvalidKeyMessage],
  ])('renders the original copy and says why when the key is %s', async (_name, pkey, message) => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {})

    const { html } = await visitWith({}, { pkey })

    expect(html).toContain('Original headline')
    expect(logged).toHaveBeenCalledWith(expect.objectContaining({ message }))
  })

  describe('test mode', () => {
    const on = { xaiku_test: 'true' }

    it.each([true, false])(
      'a passed %p reaches the browser and wins over the cookie',
      async value => {
        const byProp = await visitWith(on, { testMode: value })
        const sdk = await makeSdk({ pkey: 'pk_test_123', testMode: value })
        const bySdk = await visitWith(on, { sdk })

        expect(sdk.options.testMode).toBe(value)
        expect(byProp.props.testMode).toBe(value)
        expect(bySdk.props.testMode).toBe(value)
      }
    )

    // Handed on as a passed value, the cookie would keep test mode on after the flag is removed
    it('from the cookie stays on the server', async () => {
      const { props } = await visitWith(on)

      expect(global.fetch.mock.calls[0][1].headers['X-xaiku-test']).toBe('true')
      expect(props.testMode).toBeUndefined()
    })

    it.each([undefined, true])(
      'of an SDK it passes (testMode %p) marks the page as test, whatever the prop says',
      async testMode => {
        requestWith(on)
        const sdk = await makeSdk({ pkey: 'pk_test_123', testMode })
        const { props } = await visitWith(on, { sdk, testMode: false })
        expect(props).toMatchObject({ testMode: false, isRenderedInTestMode: true })
      }
    )

    it('from the cookie tells the browser which copy the page shows', async () => {
      expect((await visitWith(on)).props.isRenderedInTestMode).toBe(true)
      expect((await visitWith({})).props.isRenderedInTestMode).toBe(false)
      expect((await visitWith(on, { testMode: false })).props.isRenderedInTestMode).toBe(false)

      jest.spyOn(console, 'error').mockImplementation(() => {})
      global.fetch.mockRejectedValue(new Error('down'))
      expect((await visitWith(on)).props.isRenderedInTestMode).toBe(false)
    })
  })

  it('waits one second for xaiku, or as long as you say', async () => {
    requestWith({})

    expect((await makeSdk({ pkey: 'pk_test_123' })).options.requestTimeout).toBe(1000)
    expect(
      (await makeSdk({ pkey: 'pk_test_123', requestTimeout: 3000 })).options.requestTimeout
    ).toBe(3000)
  })

  it('keeps its own waiting time from the browser, which may still get an answer', async () => {
    const { props } = await visitWith({}, { requestTimeout: 300 })
    expect(props).not.toHaveProperty('requestTimeout')
  })

  it('tells the browser SDK that it runs in Next.js', async () => {
    const { props } = await visitWith({})
    expect(props).toMatchObject({ framework: 'nextjs', frameworkVersion: nextPackage.version })
  })

  it('lets Next.js see that the page needs the request', async () => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => {})
    const bailout = new DynamicServerError('Route / used `cookies`')
    cookies.mockRejectedValue(bailout)

    await expect(XaikuProvider({ pkey: 'pk_test_123' })).rejects.toBe(bailout)
    expect(logged).not.toHaveBeenCalled()
  })
})
