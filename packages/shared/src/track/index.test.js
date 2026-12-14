import makeListeners from '~/listeners'
import makeStorage from '~/storage'
import makeExperiments from '~/experiments'
import makeTrack from './index'

describe('track', () => {
  let sdk
  let track
  let sent

  const bodies = () => sent.map(([, body]) => JSON.parse(body).events)
  const names = () =>
    bodies()
      .flat()
      .map(event => event.eventName)

  beforeEach(async () => {
    jest.useFakeTimers()
    sent = []
    navigator.sendBeacon = jest.fn((url, body) => sent.push([url, body]))
    performance.getEntriesByType = () => [{ loadEventEnd: 1_000 }]
    sdk = {
      apiUrl: 'https://api.test',
      pkey: 'pk_test',
      options: {
        store: { name: 'memory' },
        skipExperiments: true,
        variants: { e1: { selected: { id: 'v1' } } },
      },
      ...makeListeners(),
    }
    sdk.storage = makeStorage(sdk)
    await makeExperiments(sdk)
    track = makeTrack(sdk)
  })

  afterEach(() => {
    track.destroy()
    delete navigator.sendBeacon
    delete performance.getEntriesByType
    jest.useRealTimers()
  })

  it('measures an experiment after its first view and leaves with sendBeacon on hide', () => {
    track.events.trackView({ experimentId: 'e1', partId: 'headline' })
    track.events.trackView({ experimentId: 'e1' })
    track.events.trackView({ experimentId: 'e1' })
    jest.advanceTimersByTime(4_000)

    window.dispatchEvent(new Event('pagehide'))
    window.dispatchEvent(new Event('pagehide'))

    expect(names()).toEqual([
      'impression',
      'impression',
      'performance',
      'impression',
      'dwell_time',
      'scroll_depth',
    ])
    const events = bodies().flat()
    expect(events.find(e => e.eventName === 'dwell_time')).toMatchObject({
      experimentId: 'e1',
      variantId: 'v1',
      timeOnPage: 4,
    })
    expect(events.find(e => e.eventName === 'performance')).toMatchObject({
      experimentId: 'e1',
      variantId: 'v1',
      loadTime: 1,
    })
  })

  it('sends a big hide batch in several requests the server accepts', () => {
    const count = 51
    for (let i = 0; i < count; i++) sdk.options.variants[`x${i}`] = { selected: { id: 'v1' } }
    for (let i = 0; i < count; i++) track.events.trackView({ experimentId: `x${i}` })
    sent.length = 0

    window.dispatchEvent(new Event('pagehide'))

    expect(sent.length).toBeGreaterThan(1)
    bodies().forEach(events => expect(events.length).toBeLessThanOrEqual(100))
    expect(names().filter(name => name === 'dwell_time')).toHaveLength(count)
    expect(names().filter(name => name === 'scroll_depth')).toHaveLength(count)
  })

  it('does not measure an experiment that only had a part view', () => {
    track.events.trackView({ experimentId: 'e1', partId: 'headline' })
    window.dispatchEvent(new Event('pagehide'))
    track.flush(true)
    expect(names()).toEqual(['impression'])
  })

  it('marks measurements as test traffic in test mode', () => {
    sdk.options.testMode = true
    track.events.trackView({ experimentId: 'e1' })
    window.dispatchEvent(new Event('pagehide'))
    expect(
      bodies()
        .flat()
        .every(event => event.test === true)
    ).toBe(true)
  })

  it('sends no measurements when the option is off', () => {
    sdk.options.skipPageMeasures = true
    track.events.trackView({ experimentId: 'e1' })
    window.dispatchEvent(new Event('pagehide'))
    track.flush(true)
    expect(names()).toEqual(['impression'])
  })
})
