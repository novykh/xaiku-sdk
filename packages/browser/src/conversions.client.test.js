import init from '.'

const variants = {
  e1: [{ id: 'a1', label: 'Control', weight: 5, control: true, parts: {} }],
  e2: [{ id: 'b1', label: 'Control', weight: 5, control: true, parts: {} }],
}

const respond = body => ({
  ok: true,
  status: 200,
  headers: new Map([['content-type', 'application/json']]),
  json: async () => body,
  text: async () => JSON.stringify(body),
})

const settled = () => new Promise(resolve => setTimeout(resolve, 60))

describe('crediting conversions', () => {
  let sdk
  let sent
  let live
  let answer

  // Only the network is faked: the server answers with the live experiments the page asked for
  beforeEach(() => {
    localStorage.clear()
    sent = []
    live = ['e1', 'e2']
    answer = Promise.resolve()
    navigator.sendBeacon = jest.fn((_url, body) => sent.push(...JSON.parse(body).events) > 0)
    global.fetch = jest.fn(async (url, { headers, body }) => {
      if (String(url).includes('/analytics')) {
        sent.push(...JSON.parse(body).events)
        return respond({})
      }
      const asked = headers['X-experiment-ids'].split(',').filter(Boolean)
      await answer
      const served = live.filter(id => !asked.length || asked.includes(id))
      return respond({ experiments: Object.fromEntries(served.map(id => [id, variants[id]])) })
    })
  })

  afterEach(() => {
    sdk?.destroy()
    delete navigator.sendBeacon
    delete global.fetch
  })

  const openPage = experimentIds => {
    sdk?.destroy()
    sent = []
    sdk = init({ pkey: 'pk_test_123', experimentIds })
    return sdk.track.events
  }
  const recorded = (...names) =>
    sent
      .filter(({ eventName }) => names.includes(eventName))
      .map(({ eventName, experimentId, variantId }) => [eventName, experimentId, variantId])

  it('waits for the variant when the visitor converts before it has loaded', async () => {
    let load
    answer = new Promise(resolve => (load = resolve))
    const events = openPage(['e1'])

    events.trackClick({ experimentId: 'e1' })
    events.trackConversion({ experimentId: 'e1', value: 20 })
    sdk.track.flush()
    expect(recorded('click', 'conversion')).toEqual([])

    load()
    await settled()
    sdk.track.flush()

    expect(recorded('click', 'conversion')).toEqual([
      ['click', 'e1', 'a1'],
      ['conversion', 'e1', 'a1'],
    ])
    expect(sent.find(({ eventName }) => eventName === 'conversion').value).toBe(20)
  })

  it.each([
    ['the visitor leaves', () => window.dispatchEvent(new Event('pagehide'))],
    ['the SDK is shut down', () => sdk.destroy()],
  ])(
    'still sends the conversion once when %s before the variant has loaded',
    async (_name, end) => {
      let load
      answer = new Promise(resolve => (load = resolve))
      openPage(['e1']).trackConversion({ experimentId: 'e1' })

      end()
      load()
      await settled()
      sdk.track.flush()

      expect(recorded('conversion')).toEqual([['conversion', 'e1', undefined]])
    }
  )

  it('still sends the conversion when the variants cannot be loaded', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    answer = Promise.reject(new Error('down'))
    openPage(['e1']).trackConversion({ experimentId: 'e1' })

    await settled()
    sdk.track.flush()

    expect(recorded('conversion')).toEqual([['conversion', 'e1', undefined]])
  })

  it('credits a conversion on a page that asked for other experiments', async () => {
    openPage(['e1'])
    await settled()
    const events = openPage(['e2'])
    await settled()

    events.trackConversion({ experimentId: 'e1' })
    sdk.track.flush()

    expect(recorded('conversion')).toEqual([['conversion', 'e1', 'a1']])
    expect(events.trackView({ experimentId: 'e1' })).toBe(false)
    expect(sdk.getVariant('e1')).toBeNull()
  })

  it('keeps the variant of a visitor who saw another page in between', async () => {
    const [first] = variants.e1
    const twin = { ...first, id: 'a2', control: false }
    const page = weights => {
      variants.e1 = [
        { ...first, weight: weights[0] },
        { ...twin, weight: weights[1] },
      ]
    }
    page([1000, 0])
    openPage(['e1'])
    await settled()
    expect(sdk.getSelectedVariantId('e1')).toBe('a1')
    openPage(['e2'])
    await settled()

    page([0, 1000])
    openPage(['e1'])
    await settled()

    expect(sdk.getSelectedVariantId('e1')).toBe('a1')
    variants.e1 = [first]
  })

  it('credits nothing to an experiment the server no longer runs', async () => {
    openPage(['e1'])
    await settled()
    live = ['e2']
    let load
    answer = new Promise(resolve => (load = resolve))

    // An empty list asks for every live experiment
    openPage([])
    load()
    await settled()
    sdk.track.events.trackConversion({ experimentId: 'e1' })
    sdk.track.flush()

    expect(recorded('conversion')).toEqual([['conversion', 'e1', undefined]])
  })

  describe('when a server render chose the versions', () => {
    const openRendered = (ids, experimentIds) => {
      sdk?.destroy()
      sent = []
      sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        experimentIds,
        variants: Object.fromEntries(ids.map(id => [id, { selected: variants[id][0] }])),
      })
      sdk.track.events.trackConversion({ experimentId: 'e1' })
      sdk.track.flush()
    }

    it('credits a conversion on a page that asked for other experiments', () => {
      openRendered(['e1'], ['e1'])
      openRendered(['e2'], ['e2'])

      expect(recorded('conversion')).toEqual([['conversion', 'e1', 'a1']])
      expect(sdk.getVariant('e1')).toBeNull()
    })

    it.each([
      ['asked for every experiment', undefined],
      ['asked for that experiment', ['e1', 'e2']],
    ])('credits nothing to an experiment that ended when the page %s', (_name, experimentIds) => {
      openRendered(['e1'], ['e1'])
      openRendered(['e2'], experimentIds)

      expect(recorded('conversion')).toEqual([['conversion', 'e1', undefined]])
    })
  })

  it('names the version of another page to analytics tools as that page did', async () => {
    const posthog = {
      __loaded: true,
      is_capturing: () => true,
      register: jest.fn(),
      capture: jest.fn(),
    }
    openPage(['e1'])
    await settled()
    sdk.destroy()
    sdk = init({ pkey: 'pk_test_123', experimentIds: ['e2'], integrations: { posthog } })
    await settled()

    sdk.track.events.trackConversion({ experimentId: 'e1' })

    expect(posthog.capture.mock.calls[0][1].variant).toBe('Control (a1)')
  })
})
