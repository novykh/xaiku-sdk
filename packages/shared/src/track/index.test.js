import makeListeners from '~/listeners'
import makeStorage from '~/storage'
import makeExperiments from '~/experiments'
import makeTrack from './index'

describe('track', () => {
  let sdk
  let track
  let sent
  let acceptBeacon

  const bytes = body => Buffer.byteLength(body, 'utf8')
  const fetched = () => fetch.mock.calls
  const fetchedEvents = () => fetched().map(([, { body }]) => JSON.parse(body).events)
  const limit = 64 * 1024

  const bodies = () => sent.map(([, body]) => JSON.parse(body).events)
  const names = () =>
    bodies()
      .flat()
      .map(event => event.eventName)

  beforeEach(async () => {
    jest.useFakeTimers()
    sent = []
    fetch.mockResponse(JSON.stringify({}))
    acceptBeacon = () => true
    navigator.sendBeacon = jest.fn((url, body) => {
      if (!acceptBeacon(body)) return false
      sent.push([url, body])
      return true
    })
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

  describe('batching', () => {
    const add = (count, extra = {}) => {
      for (let i = 0; i < count; i++) track.addMetric({ eventName: 'click', n: i, ...extra })
    }
    const ns = () =>
      bodies()
        .flat()
        .map(event => event.n)

    it('keeps every beacon within the browser queue when the events are large', () => {
      window.history.replaceState({}, '', `/?utm_campaign=${'c'.repeat(650)}`)
      sdk.options.searchParams = ['utm_campaign']
      const count = 51
      for (let i = 0; i < count; i++) sdk.options.variants[`x${i}`] = { selected: { id: 'v1' } }
      for (let i = 0; i < count; i++) track.events.trackView({ experimentId: `x${i}` })
      sent.length = 0

      window.dispatchEvent(new Event('pagehide'))

      expect(sent.length).toBeGreaterThan(1)
      sent.forEach(([, body]) => expect(bytes(body)).toBeLessThanOrEqual(limit))
      expect(names().filter(name => name === 'dwell_time')).toHaveLength(count)
      window.history.replaceState({}, '', '/')
    })

    it('keeps the events of a declined beacon for the next flush, once and in order', () => {
      add(3)
      acceptBeacon = () => false
      track.flush(true)
      expect(sent).toHaveLength(0)

      acceptBeacon = () => true
      add(1, { n: 3 })
      track.flush(true)
      track.flush(true)

      expect(ns()).toEqual([0, 1, 2, 3])
      expect(sent).toHaveLength(1)
    })

    it('reports an event to onReport once even when its beacon is declined', () => {
      sdk.options.onReport = jest.fn()
      add(2)
      acceptBeacon = () => false
      track.flush(true)
      acceptBeacon = () => true
      track.flush(true)
      expect(sdk.options.onReport).toHaveBeenCalledTimes(1)
      expect(sdk.options.onReport.mock.calls[0][0]).toHaveLength(2)
    })

    it('does not send the events of an accepted beacon again', () => {
      add(3)
      track.flush(true)
      track.flush(true)
      jest.advanceTimersByTime(10_000)
      expect(ns()).toEqual([0, 1, 2])
      expect(fetched()).toHaveLength(0)
    })

    it('retries declined events on the interval flush', () => {
      add(2)
      acceptBeacon = () => false
      track.flush(true)
      jest.advanceTimersByTime(5_000)
      expect(
        fetchedEvents()
          .flat()
          .map(event => event.n)
      ).toEqual([0, 1])
    })

    it('keeps order when only some beacons are declined', () => {
      const pad = 'p'.repeat(20_000)
      add(4, { pad })
      let calls = 0
      acceptBeacon = () => ++calls !== 1
      track.flush(true)
      expect(ns()).toEqual([3])

      acceptBeacon = () => true
      track.flush(true)
      expect(ns()).toEqual([3, 0, 1, 2])
    })

    it('holds at most 100 events per request', () => {
      const count = 120
      for (let i = 0; i < count; i++) sdk.options.variants[`x${i}`] = { selected: { id: 'v1' } }
      for (let i = 0; i < count; i++) track.events.trackView({ experimentId: `x${i}` })
      sent.length = 0
      window.dispatchEvent(new Event('pagehide'))
      expect(sent.length).toBeGreaterThan(2)
      bodies().forEach(list => expect(list.length).toBeLessThanOrEqual(100))
      expect(names()).toHaveLength(count * 2)
    })

    it('sends an event that is too big alone and drops it when the browser declines it', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      acceptBeacon = body => bytes(body) <= limit
      track.addMetric({ eventName: 'click', n: 0 })
      track.addMetric({ eventName: 'click', n: 1, pad: 'p'.repeat(70_000) })
      track.addMetric({ eventName: 'click', n: 2 })
      track.flush(true)
      expect(ns()).toEqual([0, 2])

      track.flush(true)
      jest.advanceTimersByTime(10_000)
      expect(ns()).toEqual([0, 2])
      expect(fetched()).toHaveLength(0)
      console.error.mockRestore()
    })

    it('applies the same bounds to the normal path', () => {
      const pad = '€😀'.repeat(5_000)
      add(4, { pad })
      track.flush()
      expect(fetched().length).toBeGreaterThan(1)
      fetched().forEach(([, { body }]) => expect(bytes(body)).toBeLessThanOrEqual(limit))
      expect(
        fetchedEvents()
          .flat()
          .map(event => event.n)
      ).toEqual([0, 1, 2, 3])
    })
  })
})
