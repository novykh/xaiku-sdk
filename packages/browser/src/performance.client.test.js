import init from '.'

const original = global.PerformanceObserver

let observers

// Hands over earlier entries only when asked to, as a browser does
class BrowserPerformanceObserver {
  static supportedEntryTypes = ['longtask', 'navigation', 'paint']
  static earlier = []

  constructor(callback) {
    this.callback = callback
    observers.push(this)
  }

  observe({ type, buffered }) {
    this.type = type
    const entries = BrowserPerformanceObserver.earlier.filter(entry => entry.entryType === type)
    if (buffered && entries.length) this.add(...entries)
  }

  add(...entries) {
    if (!this.stopped) this.callback({ getEntries: () => entries })
  }

  disconnect() {
    this.stopped = true
  }
}

const types = () => observers.filter(({ stopped }) => !stopped).map(({ type }) => type)
const delivered = () => new Promise(resolve => setTimeout(resolve))
const start = () => init({ pkey: 'pk_test_123', skipExperiments: true })
const task = name => ({ entryType: 'longtask', name })

beforeEach(() => {
  observers = []
  BrowserPerformanceObserver.earlier = []
  global.PerformanceObserver = BrowserPerformanceObserver
})

afterEach(() => {
  global.PerformanceObserver = original
})

describe('performance entries', () => {
  it('are watched only for the types somebody listens to', () => {
    const sdk = start()
    expect(types()).toEqual([])

    sdk.on('longtask', () => {})
    sdk.on('longtask:list', () => {})
    sdk.on('metric:other', () => {})

    expect(types()).toEqual(['longtask'])
  })

  it.each(['paint', 'paint:list', 'first-paint', 'first-contentful-paint'])(
    'of paint reach a %s listener',
    async name => {
      const first = { entryType: 'paint', name: 'first-paint' }
      const content = { entryType: 'paint', name: 'first-contentful-paint' }
      BrowserPerformanceObserver.earlier = [first, content]
      const seen = []

      start().once(name, entry => seen.push(entry))
      await delivered()

      expect(seen).toEqual(
        {
          paint: [first, content],
          'paint:list': [[first, content]],
          'first-paint': [first],
          'first-contentful-paint': [content],
        }[name].slice(0, 1)
      )
    }
  )

  it('reach a listener chained to another', async () => {
    BrowserPerformanceObserver.earlier = [task('early')]
    const seen = []

    start()
      .on('hide', () => {})
      .on('longtask', entry => seen.push(entry.name))
    await delivered()

    expect(seen).toEqual(['early'])
  })

  it('are not repeated for a listener that comes back', async () => {
    BrowserPerformanceObserver.earlier = [task('early')]
    const seen = []
    const sdk = start()

    sdk.on('longtask', () => {})()
    await delivered()
    sdk.on('longtask', entry => seen.push(entry.name))
    observers[0].add(task('late'))
    await delivered()

    expect(seen).toEqual(['late'])
  })

  it('still arrive after offAll', async () => {
    const seen = []
    const sdk = start()

    sdk.offAll()
    sdk.on('longtask', entry => seen.push(entry.name))
    observers[0].add(task('late'))
    await delivered()

    expect(seen).toEqual(['late'])
  })

  it.each([
    ['the page was hidden', sdk => sdk.trigger('hide')],
    ['the SDK was shut down', sdk => sdk.destroy()],
    ['that type was disconnected', sdk => sdk.pos.disconnect('longtask')],
  ])('stay off once %s', (_when, stop) => {
    const sdk = start()
    sdk.on('paint', () => {})
    stop(sdk)

    sdk.on('longtask', () => {})

    expect(types()).not.toContain('longtask')
  })

  it('disconnecting one type leaves the others on', () => {
    const sdk = start()
    sdk.on('paint', () => {})

    sdk.pos.disconnect('longtask')

    expect(types()).toEqual(['paint'])
  })
})
