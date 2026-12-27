import React from 'react'
import { renderToString } from 'react-dom/server'
import { cookies } from 'next/headers'
import { Text } from '@xaiku/react'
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

describe('server XaikuProvider', () => {
  beforeEach(() => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(async () => new Response(JSON.stringify({ experiments })))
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
})
