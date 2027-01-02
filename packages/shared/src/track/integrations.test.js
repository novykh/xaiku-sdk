import { PostHog } from 'posthog-js'
import makeListeners from '~/listeners'
import makeStorage from '~/storage'
import makeExperiments from '~/experiments'
import makeTrack from './index'

const control = { id: '65abc0000000000000aaaaaa', label: 'Control', control: true }
const selected = { id: '65abc0000000000000bbbbbb', label: '#2' }
const shown = {
  experiment_id: 'e1',
  variant_id: selected.id,
  variant: '#2 (bbbbbb)',
}

describe('PostHog integration, with the real posthog-js', () => {
  let captured
  let posthog
  let track
  let tokens = 0

  // before_send sees each event as PostHog would send it; returning null keeps it off the network
  const start = (options = {}) =>
    posthog.init(`phc_${++tokens}`, {
      capture_pageview: false,
      autocapture: false,
      advanced_disable_flags: true,
      disable_external_dependency_loading: true,
      opt_out_useragent_filter: true,
      before_send: event => {
        captured.push(event)
        return null
      },
      ...options,
    })

  const makeTracked = async (options = {}) => {
    const sdk = {
      apiUrl: 'https://api.test',
      pkey: 'pk_test',
      options: {
        store: { name: 'memory' },
        skipExperiments: true,
        variants: { e1: { selected, control } },
        integrations: { posthog },
        ...options,
      },
      ...makeListeners(),
    }
    sdk.storage = makeStorage(sdk)
    await makeExperiments(sdk)
    track = makeTrack(sdk)
    return track.events
  }

  const events = () => captured.filter(({ event }) => event.startsWith('xaiku_'))
  const names = () => events().map(({ event }) => event)

  beforeEach(() => {
    jest.useFakeTimers()
    fetch.mockResponse(JSON.stringify({}))
    captured = []
    posthog = new PostHog()
  })

  afterEach(() => {
    track.destroy()
    delete window.posthog
    localStorage.clear()
    jest.useRealTimers()
  })

  it('sends one view for an experiment, however many text parts it has', async () => {
    start()
    const { trackView } = await makeTracked()

    trackView({ experimentId: 'e1' })
    trackView({ experimentId: 'e1', partId: 'headline' })
    trackView({ experimentId: 'e1', partId: 'cta' })

    expect(names()).toEqual(['xaiku_variant_shown'])
    expect(events()[0].properties).toMatchObject(shown)
  })

  it('sends a conversion with its value, and no other xaiku event', async () => {
    start()
    const { trackConversion, trackClick } = await makeTracked()

    trackClick({ experimentId: 'e1' })
    trackConversion({ experimentId: 'e1', value: 49.99 })
    trackConversion({ experimentId: 'e1' })

    expect(names()).toEqual(['xaiku_conversion', 'xaiku_conversion'])
    expect(events()[0].properties).toMatchObject({ ...shown, value: 49.99 })
    expect(events()[1].properties).not.toHaveProperty('value')
  })

  it('puts the variant on the view itself and on the later events of the site', async () => {
    start()
    const { trackView } = await makeTracked()

    posthog.capture('before')
    trackView({ experimentId: 'e1' })
    posthog.capture('signed_up')

    expect(captured.map(({ event, properties }) => [event, properties.xaiku_e1])).toEqual([
      ['before', undefined],
      ['xaiku_variant_shown', '#2 (bbbbbb)'],
      ['signed_up', '#2 (bbbbbb)'],
    ])
  })

  it('names the variant by its id when the API gave no label', async () => {
    start()
    const { trackView } = await makeTracked({
      variants: { e1: { selected: { id: selected.id }, control } },
    })

    trackView({ experimentId: 'e1' })

    expect(events()[0].properties.variant).toBe(selected.id)
  })

  it('keeps events until PostHog has started, then sends each once and in order', async () => {
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })
    trackConversion({ experimentId: 'e1' })
    jest.advanceTimersByTime(5_000)

    start()
    jest.advanceTimersByTime(5_000)

    expect(names()).toEqual(['xaiku_variant_shown', 'xaiku_conversion'])
  })

  it('finds a window.posthog that appears later when the option is true', async () => {
    const { trackView } = await makeTracked({ integrations: { posthog: true } })
    trackView({ experimentId: 'e1' })

    start()
    const look = jest.fn(() => posthog)
    Object.defineProperty(window, 'posthog', { configurable: true, get: look })
    jest.advanceTimersByTime(1_000)
    expect(names()).toEqual(['xaiku_variant_shown'])

    look.mockClear()
    jest.advanceTimersByTime(10_000)
    expect(look).not.toHaveBeenCalled()
  })

  it('waits for the visitor to agree, and sends nothing before', async () => {
    start({ opt_out_capturing_by_default: true })
    const { trackView } = await makeTracked()
    trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(60_000)
    expect(events()).toEqual([])
    expect(posthog.get_property('xaiku_e1')).toBeUndefined()

    posthog.opt_in_capturing()
    jest.advanceTimersByTime(1_000)

    expect(names()).toEqual(['xaiku_variant_shown'])
  })

  it('keeps at most 50 waiting events', async () => {
    const { trackConversion } = await makeTracked()
    for (let i = 0; i < 60; i++) trackConversion({ experimentId: 'e1', value: i })

    start()
    jest.advanceTimersByTime(1_000)

    expect(events().map(({ properties }) => properties.value)).toEqual(
      Array.from({ length: 50 }, (_, i) => i)
    )
  })

  it('sends nothing in test mode and says what it would have sent', async () => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    start()
    const { trackView } = await makeTracked({ testMode: true })

    trackView({ experimentId: 'e1' })

    expect(events()).toEqual([])
    expect(posthog.get_property('xaiku_e1')).toBeUndefined()
    expect(console.info).toHaveBeenCalledWith(expect.any(String), 'xaiku_variant_shown', shown)
  })

  it('does nothing when the option is not set, even with PostHog on the page', async () => {
    start()
    window.posthog = posthog
    const { trackView } = await makeTracked({ integrations: undefined })

    trackView({ experimentId: 'e1' })

    expect(events()).toEqual([])
  })

  it('still sends to xaiku when PostHog throws, and keeps the error off the site', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('broken')
    start()
    posthog.capture = () => {
      throw error
    }
    const { trackConversion } = await makeTracked()

    expect(() => trackConversion({ experimentId: 'e1' })).not.toThrow()
    track.flush()

    expect(console.error).toHaveBeenCalledWith(error)
    expect(JSON.parse(fetch.mock.calls[0][1].body).events).toHaveLength(1)
  })

  it('still sends a waiting view after the SDK is shut down, and takes nothing new', async () => {
    const { trackView } = await makeTracked()
    trackView({ experimentId: 'e1' })

    track.destroy()
    trackView({ experimentId: 'e1' })
    start()
    jest.advanceTimersByTime(5_000)

    expect(names()).toEqual(['xaiku_variant_shown'])
  })

  it('sends what waits when the visitor leaves right after agreeing', async () => {
    start({ opt_out_capturing_by_default: true })
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })
    trackConversion({ experimentId: 'e1' })

    posthog.opt_in_capturing()
    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pagehide'))

    expect(names()).toEqual(['xaiku_variant_shown', 'xaiku_conversion'])
  })

  it('never sends what happened between declining and accepting', async () => {
    start({ opt_out_capturing_by_default: true })
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })
    posthog.opt_out_capturing()
    trackConversion({ experimentId: 'e1', value: 1 })

    posthog.opt_in_capturing()
    trackConversion({ experimentId: 'e1', value: 2 })
    jest.advanceTimersByTime(5_000)

    expect(events().map(({ event, properties }) => [event, properties.value])).toEqual([
      ['xaiku_variant_shown', undefined],
      ['xaiku_conversion', 2],
    ])
  })

  it('keeps sending after a decline when PostHog itself goes on without cookies', async () => {
    start({ cookieless_mode: 'on_reject' })
    const { trackConversion } = await makeTracked()
    posthog.opt_out_capturing()

    trackConversion({ experimentId: 'e1' })

    expect(names()).toEqual(['xaiku_conversion'])
  })

  it('gives a late event the time and page it happened on', async () => {
    window.history.replaceState(null, '', '/landing?email=a@b.c')
    const { trackView, trackConversion } = await makeTracked()
    const seenAt = Date.now()
    trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(3_000)
    window.history.replaceState(null, '', '/checkout')

    start()
    posthog.capture('signed_up')
    jest.advanceTimersByTime(1_000)
    const capture = jest.spyOn(posthog, 'capture')
    trackConversion({ experimentId: 'e1' })

    // A timestamp makes PostHog skip its batching, so only late events get one
    expect(capture.mock.calls[0]).toHaveLength(2)
    const [view, conversion] = events()
    expect(view.timestamp.getTime()).toBe(seenAt)
    expect(view.properties).toMatchObject({
      $pathname: '/landing',
      $current_url: `${window.location.origin}/landing`,
    })
    expect(conversion.timestamp.getTime()).toBe(Date.now())
    expect(conversion.properties.$pathname).toBe('/checkout')
  })

  it('stores and sends nothing before consent on a posthog-js without is_capturing', async () => {
    start({ opt_out_capturing_by_default: true })
    const older = {
      __loaded: true,
      register: properties => posthog.register(properties),
      capture: (...args) => posthog.capture(...args),
      has_opted_out_capturing: () => posthog.has_opted_out_capturing(),
    }
    const { trackView } = await makeTracked({ integrations: { posthog: older } })
    trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(5_000)
    expect(posthog.get_property('xaiku_e1')).toBeUndefined()
    expect(events()).toEqual([])

    posthog.opt_in_capturing()
    jest.advanceTimersByTime(1_000)

    expect(names()).toEqual(['xaiku_variant_shown'])
  })

  it('puts the variant back on later events when a visitor converts after logging out', async () => {
    start()
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })
    posthog.reset()

    trackConversion({ experimentId: 'e1' })
    posthog.capture('bought')

    expect(captured.at(-1).properties.xaiku_e1).toBe('#2 (bbbbbb)')
  })

  it.each([
    ['49.99', 49.99],
    [' 120 ', 120],
    ['0', 0],
    ['-5.5', -5.5],
  ])('sends the amount %p as a number, without a warning', async (value, amount) => {
    const warned = jest.spyOn(console, 'warn').mockImplementation(() => {})
    start()
    const { trackConversion } = await makeTracked()

    trackConversion({ experimentId: 'e1', value })

    expect(events()[0].properties.value).toBe(amount)
    expect(warned).not.toHaveBeenCalled()
  })

  it.each([NaN, Infinity, '49,99', '1,299.00', '€49', '49.99 USD', '1e3', '', true, {}])(
    'sends the conversion without the unclear amount %p, and says so',
    async value => {
      const warned = jest.spyOn(console, 'warn').mockImplementation(() => {})
      start()
      const { trackConversion } = await makeTracked()

      trackConversion({ experimentId: 'e1', value })

      expect(names()).toEqual(['xaiku_conversion'])
      expect(events()[0].properties).not.toHaveProperty('value')
      expect(warned).toHaveBeenCalledWith(expect.stringContaining('without its value'), value)
    }
  )

  it.each([undefined, null])('says nothing when there is no amount (%p)', async value => {
    const warned = jest.spyOn(console, 'warn').mockImplementation(() => {})
    start()
    const { trackConversion } = await makeTracked()

    trackConversion({ experimentId: 'e1', value })

    expect(events()[0].properties).not.toHaveProperty('value')
    expect(warned).not.toHaveBeenCalled()
  })

  it('says in test mode when PostHog cannot be found', async () => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    const { trackView } = await makeTracked({ testMode: true, integrations: { posthog: true } })

    trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(5_000)

    expect(console.info).toHaveBeenCalledTimes(1)
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining('waiting for PostHog'))
  })
})

describe("GA4 integration, with the commands of Google's own tag snippet", () => {
  let track

  const installGtag = () => {
    window.dataLayer = window.dataLayer || []
    window.gtag = function () {
      window.dataLayer.push(arguments)
    }
  }

  const makeTracked = async (options = {}) => {
    const sdk = {
      apiUrl: 'https://api.test',
      pkey: 'pk_test',
      options: {
        store: { name: 'memory' },
        skipExperiments: true,
        variants: { e1: { selected, control } },
        integrations: { ga4: true },
        ...options,
      },
      ...makeListeners(),
    }
    sdk.storage = makeStorage(sdk)
    await makeExperiments(sdk)
    track = makeTrack(sdk)
    return track.events
  }

  const sent = () =>
    Array.from(window.dataLayer ?? [], command => Array.from(command)).filter(
      ([command]) => command === 'event'
    )

  beforeEach(() => {
    jest.useFakeTimers()
    fetch.mockResponse(JSON.stringify({}))
  })

  afterEach(() => {
    track.destroy()
    delete window.gtag
    delete window.dataLayer
    jest.useRealTimers()
  })

  it('sends one view per experiment, and conversions with their value', async () => {
    installGtag()
    window.gtag('config', 'G-1')
    const { trackView, trackConversion } = await makeTracked()

    trackView({ experimentId: 'e1' })
    trackView({ experimentId: 'e1', partId: 'headline' })
    trackConversion({ experimentId: 'e1', value: 49.99 })

    expect(sent()).toEqual([
      ['event', 'xaiku_variant_shown', shown],
      ['event', 'xaiku_conversion', { ...shown, value: 49.99 }],
    ])
  })

  it('waits for config when a consent banner has already defined gtag', async () => {
    installGtag()
    window.gtag('consent', 'default', { analytics_storage: 'denied' })
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })
    trackConversion({ experimentId: 'e1' })
    jest.advanceTimersByTime(5_000)
    expect(sent()).toEqual([])

    window.gtag('config', 'G-1')
    jest.advanceTimersByTime(5_000)

    expect(sent().map(([, name]) => name)).toEqual(['xaiku_variant_shown', 'xaiku_conversion'])
  })

  it('is not set up by the config of Google Ads alone', async () => {
    installGtag()
    window.gtag('config', 'AW-1')
    const { trackView } = await makeTracked()
    trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(5_000)
    expect(sent()).toEqual([])

    window.gtag('config', 'G-1')
    jest.advanceTimersByTime(1_000)

    expect(sent()).toHaveLength(1)
  })

  it('gives a late event the page it happened on, without its query', async () => {
    window.history.replaceState(null, '', '/landing?email=a@b.c')
    installGtag()
    const { trackView } = await makeTracked()
    trackView({ experimentId: 'e1' })
    window.history.replaceState(null, '', '/checkout')

    window.gtag('config', 'GT-1')
    jest.advanceTimersByTime(1_000)

    expect(sent()).toEqual([
      [
        'event',
        'xaiku_variant_shown',
        { ...shown, page_location: `${window.location.origin}/landing` },
      ],
    ])
  })

  it('keeps sending after Google has trimmed config from the data layer', async () => {
    installGtag()
    window.gtag('config', 'G-1')
    const { trackView, trackConversion } = await makeTracked()
    trackView({ experimentId: 'e1' })

    window.dataLayer.length = 0
    trackConversion({ experimentId: 'e1' })

    expect(sent().map(([, name]) => name)).toEqual(['xaiku_conversion'])
  })

  it('sends through gtag alone when the data layer has another name', async () => {
    window.gtag = jest.fn()
    const { trackView } = await makeTracked()

    trackView({ experimentId: 'e1' })

    expect(window.gtag).toHaveBeenCalledWith('event', 'xaiku_variant_shown', shown)
  })

  it('sends to GA4 while PostHog is still waiting', async () => {
    installGtag()
    window.gtag('config', 'G-1')
    const { trackView } = await makeTracked({ integrations: { posthog: true, ga4: true } })

    trackView({ experimentId: 'e1' })

    expect(sent()).toHaveLength(1)
  })

  it('sends nothing in test mode and names each tool it skipped', async () => {
    jest.spyOn(console, 'info').mockImplementation(() => {})
    installGtag()
    window.gtag('config', 'G-1')
    const { trackView } = await makeTracked({
      testMode: true,
      integrations: { posthog: { __loaded: true }, ga4: true },
    })

    trackView({ experimentId: 'e1' })

    expect(sent()).toEqual([])
    expect(console.info.mock.calls.map(([message]) => message)).toEqual([
      expect.stringContaining('PostHog'),
      expect.stringContaining('GA4'),
    ])
  })
})
