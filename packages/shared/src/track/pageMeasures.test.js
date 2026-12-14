import makeListeners from '~/listeners'
import makePageMeasures from './pageMeasures'

const setLayout = ({ scrollHeight, innerHeight }) => {
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: scrollHeight,
    configurable: true,
  })
  Object.defineProperty(document.body, 'scrollHeight', { value: scrollHeight, configurable: true })
  Object.defineProperty(window, 'innerHeight', { value: innerHeight, configurable: true })
}

const scrollTo = top => {
  Object.defineProperty(window, 'pageYOffset', { value: top, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}

const hide = (type = 'pagehide') => {
  if (type === 'visibilitychange') {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
  }
  window.dispatchEvent(new Event(type))
  document.dispatchEvent(new Event(type))
}

const setNavigation = loadEventEnd => {
  performance.getEntriesByType = type => (type === 'navigation' ? [{ loadEventEnd }] : [])
}

describe('page measures', () => {
  let sdk
  let reports
  let flush
  let measures

  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    sdk = { options: {}, ...makeListeners() }
    reports = []
    sdk.on('metric:report', (name, metric) => reports.push([name, metric]))
    flush = jest.fn(addMetrics => addMetrics())
    setLayout({ scrollHeight: 2000, innerHeight: 1000 })
    scrollTo(0)
    setNavigation(1500)
    measures = makePageMeasures(sdk, { flushOnHide: flush })
  })

  afterEach(() => {
    measures.destroy()
    delete performance.getEntriesByType
    delete document.readyState
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    jest.useRealTimers()
  })

  it('sends the load time in seconds, once, with the experiment and version', () => {
    measures.start('e1', 'v1')
    measures.start('e1', 'v1')
    expect(reports).toEqual([
      ['performance', { experimentId: 'e1', variantId: 'v1', loadTime: 1.5 }],
    ])
  })

  it('reads the load time after the load event when it was not ready', () => {
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true })
    setNavigation(0)
    measures.start('e1', 'v1')
    expect(reports).toEqual([])

    setNavigation(2500)
    window.dispatchEvent(new Event('load'))
    jest.advanceTimersByTime(0)
    expect(reports).toEqual([
      ['performance', { experimentId: 'e1', variantId: 'v1', loadTime: 2.5 }],
    ])

    window.dispatchEvent(new Event('load'))
    jest.advanceTimersByTime(0)
    expect(reports).toHaveLength(1)
  })

  it('sends time on page and scroll depth once on the first hide, then flushes for unload', () => {
    measures.start('e1', 'v1')
    reports.length = 0
    jest.advanceTimersByTime(12_500)
    scrollTo(250)
    scrollTo(600)
    scrollTo(100)

    hide('pagehide')

    expect(reports).toEqual([
      ['dwell_time', { experimentId: 'e1', variantId: 'v1', timeOnPage: 12.5 }],
      ['scroll_depth', { experimentId: 'e1', variantId: 'v1', scrollDepth: 60 }],
    ])
    expect(flush).toHaveBeenCalledTimes(1)

    hide('visibilitychange')
    hide('pagehide')
    expect(reports).toHaveLength(2)
    expect(flush).toHaveBeenCalledTimes(1)
  })

  it('reports on visibilitychange to hidden', () => {
    measures.start('e1', 'v1')
    reports.length = 0
    jest.advanceTimersByTime(3000)
    hide('visibilitychange')
    expect(reports.map(([name]) => name)).toEqual(['dwell_time', 'scroll_depth'])
    expect(reports[0][1].timeOnPage).toBe(3)
  })

  it('ignores visibilitychange while the page is still visible', () => {
    measures.start('e1', 'v1')
    reports.length = 0
    document.dispatchEvent(new Event('visibilitychange'))
    expect(reports).toEqual([])
    expect(flush).not.toHaveBeenCalled()
  })

  it('reports each experiment separately from its own first view', () => {
    measures.start('e1', 'v1')
    jest.advanceTimersByTime(4000)
    measures.start('e2', 'v7')
    jest.advanceTimersByTime(1000)
    reports.length = 0

    hide()

    const dwell = reports.filter(([name]) => name === 'dwell_time').map(([, m]) => m)
    expect(dwell).toEqual([
      { experimentId: 'e1', variantId: 'v1', timeOnPage: 5 },
      { experimentId: 'e2', variantId: 'v7', timeOnPage: 1 },
    ])
    expect(flush).toHaveBeenCalledTimes(1)
  })

  it('reports 100 for a page that cannot scroll', () => {
    setLayout({ scrollHeight: 800, innerHeight: 1000 })
    measures.start('e1', 'v1')
    hide()
    expect(reports.find(([name]) => name === 'scroll_depth')[1].scrollDepth).toBe(100)
  })

  it('never reports more than 100', () => {
    measures.start('e1', 'v1')
    scrollTo(5000)
    hide()
    expect(reports.find(([name]) => name === 'scroll_depth')[1].scrollDepth).toBe(100)
  })

  it('sends nothing when no view started a measurement', () => {
    hide()
    expect(reports).toEqual([])
    expect(flush).not.toHaveBeenCalled()
  })

  it('measures nothing when the option is off', () => {
    sdk.options.skipPageMeasures = true
    measures.start('e1', 'v1')
    hide()
    expect(reports).toEqual([])
    expect(flush).not.toHaveBeenCalled()
  })

  it('counts the scroll depth of each experiment only from its own first view', () => {
    measures.start('e1', 'v1')
    scrollTo(800)
    scrollTo(0)
    measures.start('e2', 'v2')
    reports.length = 0

    hide()

    const depth = reports.filter(([name]) => name === 'scroll_depth').map(([, m]) => m)
    expect(depth).toEqual([
      { experimentId: 'e1', variantId: 'v1', scrollDepth: 80 },
      { experimentId: 'e2', variantId: 'v2', scrollDepth: 0 },
    ])
  })

  it('does not let a page that is briefly too short set the depth to 100', () => {
    setLayout({ scrollHeight: 800, innerHeight: 1000 })
    measures.start('e1', 'v1')
    setLayout({ scrollHeight: 2000, innerHeight: 1000 })
    scrollTo(200)
    reports.length = 0

    hide()

    expect(reports.find(([name]) => name === 'scroll_depth')[1].scrollDepth).toBe(20)
  })

  it('starts before the body exists and samples the scroll later', () => {
    const { body } = document
    body.remove()
    try {
      expect(() => measures.start('e1', 'v1')).not.toThrow()
    } finally {
      document.documentElement.appendChild(body)
    }
    setLayout({ scrollHeight: 2000, innerHeight: 1000 })
    scrollTo(500)
    reports.length = 0

    hide()

    expect(reports.map(([name]) => name)).toEqual(['dwell_time', 'scroll_depth'])
    expect(reports[1][1].scrollDepth).toBe(50)
  })

  it('reads the load time on the next task when the page already finished loading', () => {
    setNavigation(0)
    measures.start('e1', 'v1')
    expect(reports).toEqual([])

    setNavigation(1800)
    jest.advanceTimersByTime(0)
    expect(reports).toEqual([
      ['performance', { experimentId: 'e1', variantId: 'v1', loadTime: 1.8 }],
    ])
  })

  it('cancels the pending load listener on destroy', () => {
    Object.defineProperty(document, 'readyState', { value: 'loading', configurable: true })
    setNavigation(0)
    measures.start('e1', 'v1')
    measures.destroy()

    setNavigation(2000)
    window.dispatchEvent(new Event('load'))
    jest.advanceTimersByTime(0)
    expect(reports.map(([name]) => name)).not.toContain('performance')
  })

  it('cancels the pending load read on destroy', () => {
    setNavigation(0)
    measures.start('e1', 'v1')
    measures.destroy()

    setNavigation(2000)
    jest.advanceTimersByTime(10)
    expect(reports.map(([name]) => name)).not.toContain('performance')
  })

  it('sends time on page and scroll depth at shutdown, then stops listening', () => {
    measures.start('e1', 'v1')
    jest.advanceTimersByTime(3_000)
    scrollTo(500)
    reports.length = 0

    measures.destroy()

    expect(reports).toEqual([
      ['dwell_time', { experimentId: 'e1', variantId: 'v1', timeOnPage: 3 }],
      ['scroll_depth', { experimentId: 'e1', variantId: 'v1', scrollDepth: 50 }],
    ])
    hide()
    scrollTo(1000)
    expect(reports).toHaveLength(2)
  })

  it('sends nothing at shutdown for an experiment the hide already reported', () => {
    measures.start('e1', 'v1')
    hide()
    reports.length = 0

    measures.destroy()

    expect(reports).toEqual([])
  })

  it('measures nothing once it is shut down', () => {
    measures.destroy()
    measures.start('e1', 'v1')
    jest.advanceTimersByTime(1_000)
    hide()

    expect(reports).toEqual([])
  })
})
