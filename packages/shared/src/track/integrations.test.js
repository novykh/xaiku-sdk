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

  it('stops waiting when the SDK is shut down', async () => {
    const { trackView } = await makeTracked()
    trackView({ experimentId: 'e1' })

    track.destroy()
    start()
    jest.advanceTimersByTime(5_000)

    expect(events()).toEqual([])
  })
})
