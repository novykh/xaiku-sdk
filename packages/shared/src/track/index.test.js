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
  const serverLimit = 1024 * 1024
  const fetchedNs = () =>
    fetchedEvents()
      .flat()
      .map(event => event.n)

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

  describe('shutdown', () => {
    const everySent = () => [...bodies().flat(), ...fetchedEvents().flat()]

    it('sends the time on page and scroll depth of a page that is still open', () => {
      track.events.trackView({ experimentId: 'e1' })
      jest.advanceTimersByTime(3_000)

      track.destroy()

      expect(everySent().find(e => e.eventName === 'dwell_time')).toMatchObject({
        experimentId: 'e1',
        variantId: 'v1',
        timeOnPage: 3,
      })
      expect(everySent().filter(e => e.eventName === 'scroll_depth')).toHaveLength(1)

      window.dispatchEvent(new Event('pagehide'))
      expect(everySent().filter(e => e.eventName === 'dwell_time')).toHaveLength(1)
    })

    it('sends what a beacon declined at shutdown with an ordinary request', () => {
      acceptBeacon = () => false
      track.events.trackView({ experimentId: 'e1' })
      jest.advanceTimersByTime(3_000)

      track.destroy()

      expect(
        fetchedEvents()
          .flat()
          .map(e => e.eventName)
      ).toEqual(expect.arrayContaining(['impression', 'dwell_time', 'scroll_depth']))
    })

    it('does nothing, and does not throw, when the site tracks or flushes afterwards', () => {
      track.destroy()
      const before = everySent().length

      expect(() => track.addMetric({ eventName: 'click' })).not.toThrow()
      expect(() => track.flush()).not.toThrow()
      expect(() => track.flush(true)).not.toThrow()
      expect(() => track.events.trackView({ experimentId: 'e1' })).not.toThrow()
      expect(() => track.destroy()).not.toThrow()
      jest.advanceTimersByTime(10_000)
      window.dispatchEvent(new Event('pagehide'))

      expect(everySent()).toHaveLength(before)
    })
  })

  describe('never disturbs the site', () => {
    const everySent = () => [...bodies().flat(), ...fetchedEvents().flat()]
    let pageErrors

    beforeEach(() => {
      pageErrors = jest.fn(event => event.preventDefault())
      window.addEventListener('error', pageErrors)
      jest.spyOn(console, 'error').mockImplementation(() => {})
    })

    afterEach(() => {
      window.removeEventListener('error', pageErrors)
      console.error.mockRestore()
    })

    it('does not throw into the site when an option is the wrong shape', () => {
      sdk.options.searchParams = 'utm_source'

      expect(() => track.events.trackView({ experimentId: 'e1' })).not.toThrow()
      expect(() => track.events.trackClick({ experimentId: 'e1' })).not.toThrow()
      expect(console.error).toHaveBeenCalled()
      sdk.options.searchParams = undefined
    })

    it('still sends on leaving when a listener of the site throws on our measurements', () => {
      track.events.trackView({ experimentId: 'e1' })
      sdk.on('metric:report', eventName => {
        if (eventName === 'dwell_time') throw new Error('site listener')
      })

      window.dispatchEvent(new Event('pagehide'))

      expect(pageErrors).not.toHaveBeenCalled()
      expect(names()).toContain('impression')
      expect(names()).toContain('scroll_depth')
    })

    it('finishes shutting down when a listener of the site throws', () => {
      track.events.trackView({ experimentId: 'e1' })
      sdk.on('metric:report', eventName => {
        if (eventName === 'dwell_time') throw new Error('site listener')
      })

      expect(() => track.destroy()).not.toThrow()
      const before = everySent().length
      track.addMetric({ eventName: 'click' })
      jest.advanceTimersByTime(10_000)

      expect(jest.getTimerCount()).toBe(0)
      expect(everySent()).toHaveLength(before)
    })

    it('does not leave a failed request as an unhandled rejection on the page', async () => {
      jest.useRealTimers()
      const unhandled = jest.fn()
      process.on('unhandledRejection', unhandled)
      fetch.mockReject(new Error('blocked by an ad blocker'))

      track.addMetric({ eventName: 'click' })
      track.flush()
      await new Promise(resolve => setTimeout(resolve, 20))

      process.off('unhandledRejection', unhandled)
      expect(unhandled).not.toHaveBeenCalled()
    })

    it('listens for pagehide, never unload, so the page stays in the back/forward cache', () => {
      const added = jest.spyOn(window, 'addEventListener')
      const other = makeTrack(sdk)
      const listened = added.mock.calls.map(([type]) => type)
      added.mockRestore()

      expect(listened).not.toContain('unload')
      expect(listened).not.toContain('beforeunload')

      other.addMetric({ eventName: 'click', n: 7 })
      window.dispatchEvent(new Event('pagehide'))
      expect(bodies().flat()).toContainEqual(expect.objectContaining({ n: 7 }))
      other.destroy()
    })

    it('sends the batch when the site shuts the SDK down inside its callback', () => {
      sdk.options.onReport = () => track.destroy()
      track.addMetric({ eventName: 'click', n: 1 })
      track.flush()

      expect(everySent()).toContainEqual(expect.objectContaining({ n: 1 }))
      expect(console.error).not.toHaveBeenCalled()
    })

    it('keeps the measurements when the site shuts the SDK down inside its callback', () => {
      track.events.trackView({ experimentId: 'e1' })
      jest.advanceTimersByTime(2_000)
      sdk.options.onReport = () => {
        sdk.options.onReport = null
        track.destroy()
      }
      track.flush()

      expect(everySent().map(e => e.eventName)).toEqual(
        expect.arrayContaining(['impression', 'dwell_time', 'scroll_depth'])
      )
    })
  })

  describe('where and when an experiment was seen', () => {
    afterEach(() => window.history.replaceState(null, '', '/'))

    it('sends the page the experiment was seen on, not the page the visitor left from', () => {
      window.history.replaceState(null, '', '/landing')
      track.events.trackView({ experimentId: 'e1' })
      window.history.replaceState(null, '', '/checkout')

      window.dispatchEvent(new Event('pagehide'))

      const sentFrom = name =>
        bodies()
          .flat()
          .find(e => e.eventName === name).pathname
      expect(sentFrom('dwell_time')).toBe('/landing')
      expect(sentFrom('scroll_depth')).toBe('/landing')
    })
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

    it('keeps an event the beacon cannot carry and sends it with the next ordinary request', () => {
      acceptBeacon = body => bytes(body) <= limit
      track.addMetric({ eventName: 'click', n: 0 })
      track.addMetric({ eventName: 'click', n: 1, pad: 'p'.repeat(70_000) })
      track.addMetric({ eventName: 'click', n: 2 })
      track.flush(true)
      expect(ns()).toEqual([0, 2])

      jest.advanceTimersByTime(5_000)
      expect(fetchedNs()).toEqual([1])

      jest.advanceTimersByTime(5_000)
      expect(fetched()).toHaveLength(1)
    })

    it('drops an event the server could never accept, and sends the ones around it', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      track.addMetric({ eventName: 'click', n: 0 })
      track.addMetric({ eventName: 'click', n: 1, pad: 'p'.repeat(serverLimit) })
      track.addMetric({ eventName: 'click', n: 2 })
      track.flush()

      expect(fetchedNs()).toEqual([0, 2])
      jest.advanceTimersByTime(10_000)
      expect(fetchedNs()).toEqual([0, 2])
      expect(console.error).toHaveBeenCalledTimes(1)
      console.error.mockRestore()
    })

    it('keeps every ordinary request within what the server accepts', () => {
      add(30, { pad: '€😀'.repeat(6_000) })
      track.flush()

      expect(fetched().length).toBeGreaterThan(1)
      fetched().forEach(([, { body }]) => expect(bytes(body)).toBeLessThanOrEqual(serverLimit))
      expect(fetchedNs()).toEqual(Array.from({ length: 30 }, (_, n) => n))
    })
  })

  describe('a visitor who leaves while events are being sent', () => {
    const maxKeepalive = 32 * 1024
    const pad = 'p'.repeat(20_000)
    let settle

    beforeEach(() => {
      settle = []
      fetch.mockImplementation(
        () =>
          new Promise((resolve, reject) => {
            settle.push({ answer: () => resolve(new Response('{}')), fail: reject })
          })
      )
    })

    const send = event => {
      track.addMetric({ eventName: 'click', ...event })
      track.flush()
    }
    const outlivesPage = () => fetched().map(([, { keepalive }]) => keepalive)

    it('sends a full batch in a request that outlives the page', () => {
      for (let n = 0; n < 5; n++) track.addMetric({ eventName: 'conversion', n })

      expect(fetchedNs()).toEqual([0, 1, 2, 3, 4])
      expect(outlivesPage()).toEqual([true])
    })

    it('sends an ordinary request when the ones on their way leave no room', async () => {
      send({ n: 0, pad })
      send({ n: 1, pad })
      send({ n: 2 })
      expect(outlivesPage()).toEqual([true, false, true])

      settle[0].answer()
      await jest.advanceTimersByTimeAsync(0)
      send({ n: 3, pad })

      expect(outlivesPage()).toEqual([true, false, true, true])
      expect(fetchedNs()).toEqual([0, 1, 2, 3])
    })

    it.each([
      ['Chrome/80', false],
      ['Chromium/80', false],
      ['Chrome/81', true],
      ['Chrome/120', true],
    ])('in %s, outlives the page: %s', (browser, outlives) => {
      jest
        .spyOn(navigator, 'userAgent', 'get')
        .mockReturnValue(`Mozilla/5.0 AppleWebKit/537.36 ${browser}.0.0.0 Safari/537.36`)
      const inChrome = makeTrack(sdk)
      for (let n = 0; n < 5; n++) inChrome.addMetric({ eventName: 'conversion', n })
      expect(outlivesPage()).toEqual([outlives])
      inChrome.destroy()
      jest.restoreAllMocks()
    })

    it('counts bytes, not characters', () => {
      send({ n: 0, pad: '€'.repeat(maxKeepalive / 2) })

      expect(outlivesPage()).toEqual([false])
    })

    it('makes room again after a failed request, and does not send its events twice', async () => {
      send({ n: 0, pad })
      settle[0].fail(new TypeError('Failed to fetch'))
      await jest.advanceTimersByTimeAsync(10_000)
      send({ n: 1, pad })

      expect(outlivesPage()).toEqual([true, true])
      expect(fetchedNs()).toEqual([0, 1])
      expect(sent).toHaveLength(0)
    })
  })

  describe('a page that is hidden', () => {
    const setVisibility = state => {
      Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
    }

    afterEach(() => delete document.visibilityState)

    it('sends a conversion of a page that showed no experiment, once', () => {
      track.events.trackConversion({ experimentId: 'e1' })
      setVisibility('hidden')
      expect(names()).toEqual(['conversion'])

      window.dispatchEvent(new Event('pagehide'))
      expect(names()).toEqual(['conversion'])
    })

    it('sends nothing when the page comes back', () => {
      setVisibility('hidden')
      track.events.trackConversion({ experimentId: 'e1' })
      setVisibility('visible')

      expect(sent).toHaveLength(0)
    })

    it('sends what it holds together with the page measures', () => {
      track.events.trackView({ experimentId: 'e1' })
      setVisibility('hidden')

      expect(sent).toHaveLength(1)
      expect(names()).toEqual(['impression', 'performance', 'dwell_time', 'scroll_depth'])
    })

    it('keeps a conversion waiting for its version, as the visitor may come back', () => {
      sdk.isFetchingExperiments = () => true
      track.events.trackConversion({ experimentId: 'e9' })
      setVisibility('hidden')
      expect(sent).toHaveLength(0)

      setVisibility('visible')
      sdk.setVariants({ e9: { selected: { id: 'v1' } } })
      sdk.trigger('experiments:fetched', { e9: [{ id: 'v1', weight: 5 }] })
      track.flush(true)

      expect(bodies().flat()).toEqual([
        expect.objectContaining({ eventName: 'conversion', variantId: 'v1' }),
      ])
    })

    it('stops listening once it is shut down', () => {
      const removed = jest.spyOn(document, 'removeEventListener')
      track.destroy()

      expect(removed.mock.calls.map(([type]) => type)).toContain('visibilitychange')
    })
  })

  describe('the site callback and the events it is given', () => {
    const add = count => {
      for (let i = 0; i < count; i++) track.addMetric({ eventName: 'click', n: i })
    }

    it('does not send an event the callback removed', () => {
      sdk.options.onReport = events => events.splice(1, 1)
      add(3)
      track.flush()

      expect(fetchedNs()).toEqual([0, 2])
    })

    it('sends an event the callback added and a change it made', () => {
      sdk.options.onReport = events => {
        events[0].tagged = true
        events.push({ eventName: 'click', n: 9 })
      }
      add(1)
      track.flush()

      expect(fetchedEvents().flat()).toEqual([
        { eventName: 'click', n: 0, tagged: true },
        { eventName: 'click', n: 9 },
      ])
    })

    it('sends an event tracked inside the callback, once, without calling the callback for ever', () => {
      sdk.options.onReport = jest.fn(() => track.addMetric({ eventName: 'click', n: 9 }))
      add(1)
      track.flush()
      jest.advanceTimersByTime(5_000)

      expect(fetchedNs().filter(n => n === 0)).toEqual([0])
      expect(fetchedNs()).toContain(9)
      expect(sdk.options.onReport.mock.calls.length).toBeLessThan(4)
    })

    it('keeps an event tracked inside the callback when a beacon was declined', () => {
      acceptBeacon = () => false
      let tracked = false
      sdk.options.onReport = () => {
        if (tracked) return
        tracked = true
        track.addMetric({ eventName: 'click', n: 9 })
      }
      add(1)
      track.flush(true)
      acceptBeacon = () => true
      track.flush(true)

      expect(
        bodies()
          .flat()
          .map(event => event.n)
          .sort()
      ).toEqual([0, 9])
    })

    it('never throws into the site when an event cannot be written as JSON, and sends the others', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      add(2)
      track.addMetric({ eventName: 'click', n: 2, big: 10n })
      track.addMetric({ eventName: 'click', n: 3 })

      expect(() => track.addMetric({ eventName: 'click', n: 4 })).not.toThrow()
      expect(fetchedNs()).toEqual([0, 1, 3, 4])
      expect(console.error).toHaveBeenCalledTimes(1)
      console.error.mockRestore()
    })

    it('does not throw into the site when the callback throws, and still sends', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      sdk.options.onReport = () => {
        throw new Error('site bug')
      }
      add(4)

      expect(() => track.addMetric({ eventName: 'click', n: 4 })).not.toThrow()
      expect(fetchedNs()).toEqual([0, 1, 2, 3, 4])
      console.error.mockRestore()
    })
  })
})
