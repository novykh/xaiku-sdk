import React from 'react'
import { act } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import XaikuProvider, { useSdk } from './provider'
import Experiment from './experiment'
import { Text, useText } from './text'

const selected = {
  id: 'v2',
  weight: 5,
  parts: { headline: 'Variant headline', cta: 'Variant cta' },
}
const control = {
  id: 'v1',
  weight: 5,
  control: true,
  parts: { headline: 'Control headline', cta: 'Control cta' },
}

// What the Next.js server provider hands over: the selection the server made for this visitor
const serverProps = {
  pkey: 'pk_test_123',
  guid: '11111111-1111-4111-8111-111111111111',
  variants: { e1: { selected, control } },
  skipExperiments: true,
  store: { name: 'memory' },
  skipClient: true,
}

const Cta = () => <button>{useText('e1', 'cta', 'Original cta')}</button>

let sdk
const SdkProbe = () => {
  sdk = useSdk()
  return null
}

const App = props => (
  <XaikuProvider {...serverProps} {...props}>
    <SdkProbe />
    <Experiment id="e1">
      <Text id="headline">
        <h1>Original headline</h1>
      </Text>
      <Text id="headline" control>
        <h2>Original headline</h2>
      </Text>
      <Cta />
    </Experiment>
  </XaikuProvider>
)

describe('server render with the selection the server made', () => {
  let container
  let root

  beforeEach(() => {
    sdk = null
    container = document.createElement('div')
    document.body.appendChild(container)
  })

  afterEach(() => {
    act(() => root?.unmount())
    root = null
    container.remove()
  })

  it('the server HTML holds the assigned variant, not the original copy', () => {
    const html = renderToString(<App />)

    expect(html).toContain('<h1 data-xaiku-experimentid="e1" data-xaiku-partid="headline">')
    expect(html).toContain('Variant headline')
    expect(html).toContain('<h2 data-xaiku-experimentid="e1" data-xaiku-partid="headline">')
    expect(html).toContain('Control headline')
    expect(html).toContain('<button>Variant cta</button>')
    expect(html).not.toContain('Original')
  })

  it('the server HTML holds the original copy when the server made no selection', () => {
    const html = renderToString(<App variants={undefined} />)

    expect(html).toContain('Original headline')
    expect(html).toContain('<button>Original cta</button>')
    expect(html).not.toContain('Variant')
  })

  it('hydrates without a mismatch and keeps the variant once the client SDK exists', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {})
    const recoverable = jest.fn()
    const reported = []
    container.innerHTML = renderToString(<App />)
    const serverHtml = container.innerHTML

    await act(async () => {
      root = hydrateRoot(container, <App onReport={events => reported.push(...events)} />, {
        onRecoverableError: recoverable,
      })
    })

    expect(errors).not.toHaveBeenCalled()
    expect(recoverable).not.toHaveBeenCalled()
    expect(sdk).not.toBeNull()
    expect(container.innerHTML).toBe(serverHtml)
    expect(sdk.getVariantId('e1')).toBe('v2')
    expect(sdk.guid).toBe(serverProps.guid)
    expect(fetch).not.toHaveBeenCalled()

    window.dispatchEvent(new Event('pagehide'))

    const impressions = reported
      .filter(event => event.eventName === 'impression')
      .map(({ experimentId, variantId, partId }) => ({ experimentId, variantId, partId }))
    expect(impressions).toEqual([
      { experimentId: 'e1', variantId: 'v2', partId: undefined },
      { experimentId: 'e1', variantId: 'v2', partId: 'headline' },
    ])
  })

  it('does not flash the version of a stopped experiment', async () => {
    localStorage.setItem('__xaiku__variants__', JSON.stringify({ e1: { selected, control } }))
    fetch.mockImplementation(() => new Promise(() => {}))
    const stopped = { variants: {}, skipExperiments: false, store: { name: 'localStorage' } }
    container.innerHTML = renderToString(<App {...stopped} />)
    const serverHtml = container.innerHTML

    await act(async () => {
      root = hydrateRoot(container, <App {...stopped} />)
    })

    expect(sdk).not.toBeNull()
    expect(serverHtml).toContain('Original headline')
    expect(container.innerHTML).toBe(serverHtml)
    localStorage.clear()
  })
})
