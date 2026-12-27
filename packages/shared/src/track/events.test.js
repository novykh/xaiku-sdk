import makeListeners from '~/listeners'
import makeStorage from '~/storage'
import makeExperiments from '~/experiments'
import makeEvents from './events'

describe('track events', () => {
  let events
  let reports
  let sdk

  beforeEach(async () => {
    sdk = {
      options: {
        store: { name: 'memory' },
        skipExperiments: true,
        variants: { e1: { selected: { id: 'v1' } } },
      },
      ...makeListeners(),
    }
    sdk.storage = makeStorage(sdk)
    await makeExperiments(sdk)
    reports = []
    sdk.on('metric:report', (name, metric) => reports.push([name, metric]))
    events = makeEvents(sdk).events
  })

  it('trackView sends an impression with the selected variant', () => {
    expect(events.trackView({ experimentId: 'e1' })).toBe(true)
    expect(reports).toEqual([['impression', { experimentId: 'e1', variantId: 'v1' }]])
  })

  it('trackView sends nothing when no variant is selected', () => {
    expect(events.trackView({ experimentId: 'e2' })).toBe(false)
    expect(reports).toEqual([])
  })

  it('trackView ignores a version that was only stored by an earlier page load', async () => {
    const fresh = {
      options: { store: { name: 'memory' }, skipExperiments: true },
      ...makeListeners(),
    }
    fresh.storage = makeStorage(fresh)
    await makeExperiments(fresh)
    fresh.storage.set('__xaiku__variants__', { e3: { selected: { id: 'old' } } })
    fresh.on('metric:report', (name, metric) => reports.push([name, metric]))

    expect(makeEvents(fresh).events.trackView({ experimentId: 'e3' })).toBe(false)
    expect(reports).toEqual([])
    fresh.storage.delete('__xaiku__variants__')
  })

  it('trackView keeps an explicit variantId and partId', () => {
    events.trackView({ experimentId: 'e1', variantId: 'v9', partId: 'headline' })
    expect(reports[0][1]).toEqual({ experimentId: 'e1', variantId: 'v9', partId: 'headline' })
  })

  it('trackClick fills in the selected variant', () => {
    events.trackClick({ experimentId: 'e1', partId: 'cta' })
    expect(reports).toEqual([['click', { experimentId: 'e1', variantId: 'v1', partId: 'cta' }]])
  })

  it('trackConversion omits variantId instead of sending null', () => {
    events.trackConversion({ experimentId: 'e2', variantId: null })
    expect(reports).toEqual([['conversion', { experimentId: 'e2' }]])
  })

  describe('manual measurements', () => {
    beforeEach(() => jest.useFakeTimers())
    afterEach(() => {
      delete performance.getEntriesByType
      jest.useRealTimers()
    })

    it('trackDwellTime sends seconds', () => {
      const timer = events.trackDwellTime({ experimentId: 'e1' })
      timer.start()
      jest.advanceTimersByTime(7_500)
      timer.stop()
      expect(reports).toEqual([['dwell_time', { experimentId: 'e1', timeOnPage: 7.5 }]])
    })

    it('trackPerformanceMetrics sends the load time in seconds', () => {
      performance.getEntriesByType = () => [{ loadEventEnd: 2_400 }]
      events.trackPerformanceMetrics({ experimentId: 'e1' })
      expect(reports).toEqual([['performance', { experimentId: 'e1', loadTime: 2.4 }]])
    })

    it('trackPerformanceMetrics sends nothing before the load event ends', () => {
      performance.getEntriesByType = () => [{ loadEventEnd: 0 }]
      events.trackPerformanceMetrics({ experimentId: 'e1' })
      expect(reports).toEqual([])
    })

    it('trackScrollDepth reports 100 on a page that cannot scroll', () => {
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: 500,
        configurable: true,
      })
      Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true })
      events.trackScrollDepth({ experimentId: 'e1' })
      window.dispatchEvent(new Event('beforeunload'))
      expect(reports).toEqual([['scroll_depth', { experimentId: 'e1', scrollDepth: 100 }]])
    })

    it('trackScrollDepth does not count a page that fit the viewport when it started', () => {
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: 500,
        configurable: true,
      })
      Object.defineProperty(document.body, 'scrollHeight', { value: 500, configurable: true })
      Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true })
      events.trackScrollDepth({ experimentId: 'e1' })
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: 2000,
        configurable: true,
      })
      Object.defineProperty(document.body, 'scrollHeight', { value: 2000, configurable: true })
      window.pageYOffset = 200
      window.dispatchEvent(new Event('scroll'))
      window.dispatchEvent(new Event('beforeunload'))
      window.pageYOffset = 0
      // earlier trackScrollDepth tests leave their beforeunload listeners on window
      expect(reports).toContainEqual(['scroll_depth', { experimentId: 'e1', scrollDepth: 20 }])
      expect(reports.map(([, metric]) => metric.scrollDepth)).not.toContain(100)
    })

    it('trackScrollDepth reports 0, not 100, when the page grew and the visitor never scrolled', () => {
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: 500,
        configurable: true,
      })
      Object.defineProperty(document.body, 'scrollHeight', { value: 500, configurable: true })
      Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true })
      window.pageYOffset = 0
      events.trackScrollDepth({ experimentId: 'grew' })
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        value: 2000,
        configurable: true,
      })
      Object.defineProperty(document.body, 'scrollHeight', { value: 2000, configurable: true })
      window.dispatchEvent(new Event('beforeunload'))

      expect(reports.filter(([, metric]) => metric.experimentId === 'grew')).toEqual([
        ['scroll_depth', { experimentId: 'grew', scrollDepth: 0 }],
      ])
    })

    it('trackBounce sends seconds under the 5 second threshold', () => {
      events.trackBounce({ experimentId: 'e1' })
      jest.advanceTimersByTime(2_000)
      window.dispatchEvent(new Event('beforeunload'))
      expect(reports.filter(([name]) => name === 'bounce')).toEqual([
        ['bounce', { experimentId: 'e1', timeOnPage: 2 }],
      ])
    })
  })

  it('trackView starts the measurements for an experiment-level view only', () => {
    const onExperimentView = jest.fn()
    const { events: withHook } = makeEvents(sdk, { onExperimentView })
    withHook.trackView({ experimentId: 'e1', partId: 'headline' })
    expect(onExperimentView).not.toHaveBeenCalled()
    withHook.trackView({ experimentId: 'e1' })
    expect(onExperimentView).toHaveBeenCalledWith('e1', 'v1')
  })

  it('trackView does not start measurements when it sends nothing', () => {
    const onExperimentView = jest.fn()
    makeEvents(sdk, { onExperimentView }).events.trackView({ experimentId: 'e2' })
    expect(onExperimentView).not.toHaveBeenCalled()
  })
})
