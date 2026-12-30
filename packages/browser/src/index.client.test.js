import { readSelectedVariantIds, selectedVariantsCookieKey } from '@xaiku/shared'
import init from '.'

describe('init in browser', () => {
  it('should not fail', () => {
    init({ pkey: 'pk_test_123', experimentIds: ['experimentId'] })
  })

  it('shuts down without throwing, twice too', () => {
    const sdk = init({ pkey: 'pk_test_123', skipExperiments: true })

    expect(() => sdk.destroy()).not.toThrow()
    expect(() => sdk.destroy()).not.toThrow()
  })

  describe('selected variants cookie', () => {
    const selected = () =>
      readSelectedVariantIds(
        document.cookie
          .split('; ')
          .find(part => part.startsWith(`${selectedVariantsCookieKey}=`))
          ?.slice(selectedVariantsCookieKey.length + 1)
      )

    beforeEach(() => {
      localStorage.clear()
      document.cookie = `${selectedVariantsCookieKey}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
    })

    it('stores the variants a server render passed in, so the next render can keep them', () => {
      init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        variantsCookie: true,
        variants: { e1: { selected: { id: 'a' } } },
      })

      expect(selected()).toEqual({ e1: 'a' })
    })

    it('stores the variant picked after a fetch', () => {
      const sdk = init({ pkey: 'pk_test_123', skipExperiments: true, variantsCookie: true })

      sdk.trigger('experiments:fetched', { e1: [{ id: 'only', weight: 5 }] })

      expect(selected()).toEqual({ e1: 'only' })
    })

    it('writes no cookie unless a server render asked for it', () => {
      const sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        variants: { e1: { selected: { id: 'a' } } },
      })

      sdk.trigger('experiments:fetched', { e1: [{ id: 'a', weight: 5 }] })

      expect(selected()).toBeNull()
    })
  })

  describe('browser attributes', () => {
    const stub = (target, key, value) => {
      Object.defineProperty(target, key, { value, configurable: true })
      return () => delete target[key]
    }

    const trackedEvent = options => {
      let reported
      const sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        skipPageMeasures: true,
        onReport: events => (reported = events),
        ...options,
      })
      sdk.trigger('metric:report', 'click', {})
      sdk.track.flush()
      sdk.destroy()
      return reported[0]
    }

    let restore

    beforeEach(() => {
      restore = []
    })

    afterEach(() => {
      restore.forEach(undo => undo())
      localStorage.clear()
    })

    it('are sent with events when the SDK is created after the document loaded', () => {
      expect(document.readyState).toBe('complete')

      expect(trackedEvent()).toMatchObject({
        eventName: 'click',
        domain: 'xaiku.com',
        userAgent: navigator.userAgent,
        windowDimensions: [window.innerWidth, window.innerHeight],
        screenResolution: `${window.screen.width}x${window.screen.height}`,
        country: 'US',
        language: 'en',
      })
    })

    it('are sent with an event tracked while the document still loads', () => {
      restore.push(stub(document, 'readyState', 'loading'))
      restore.push(stub(navigator, 'webdriver', true))

      expect(trackedEvent()).toMatchObject({
        eventName: 'click',
        domain: 'xaiku.com',
        userAgent: navigator.userAgent,
        webdriver: true,
      })
    })

    it('send webdriver true from a browser driven by automation', () => {
      restore.push(stub(navigator, 'webdriver', true))

      expect(trackedEvent().webdriver).toBe(true)
    })

    it('send webdriver false from a browser a person drives', () => {
      restore.push(stub(navigator, 'webdriver', false))

      expect(trackedEvent().webdriver).toBe(false)
    })

    it('leave webdriver out when the browser does not say', () => {
      expect(navigator.webdriver).toBeUndefined()

      expect(JSON.parse(JSON.stringify(trackedEvent()))).not.toHaveProperty('webdriver')
    })
  })

  describe('testMode', () => {
    afterEach(() => {
      localStorage.clear()
    })

    it('sets sdk.options.testMode from localStorage', () => {
      localStorage.setItem('xaiku_test', 'true')
      const sdk = init({ pkey: 'pk_test_123', experimentIds: ['experimentId'] })
      expect(sdk.options.testMode).toBe(true)
    })

    it('counts a page the server rendered in test mode as test, and still turns the cookie off', () => {
      document.cookie = 'xaiku_test=true; path=/'
      const sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        isRenderedInTestMode: true,
      })
      expect(sdk.options.testMode).toBe(true)
      expect(document.cookie).not.toContain('xaiku_test')
    })

    it('counts that page as test also when test mode is switched off by option', () => {
      const sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        testMode: false,
        isRenderedInTestMode: true,
      })
      expect(sdk.options.testMode).toBe(true)
      expect(document.cookie).not.toContain('xaiku_test')
    })

    it('keeps the flag on a page the server rendered without test mode', () => {
      localStorage.setItem('xaiku_test', 'true')
      const sdk = init({
        pkey: 'pk_test_123',
        skipExperiments: true,
        isRenderedInTestMode: false,
      })
      expect(sdk.options.testMode).toBe(true)
    })

    it('does not set sdk.options.testMode when localStorage has no xaiku_test', () => {
      const sdk = init({ pkey: 'pk_test_123', experimentIds: ['experimentId'] })
      expect(sdk.options.testMode).toBeFalsy()
    })

    it.each([
      [true, null],
      [false, 'true'],
    ])('a passed %p wins over the flag, in the cookie too', (testMode, flag) => {
      if (flag) localStorage.setItem('xaiku_test', flag)

      const sdk = init({ pkey: 'pk_test_123', skipExperiments: true, testMode })
      let sent
      sdk.options.onReport = events => (sent = events)
      sdk.track.events.trackConversion({ experimentId: 'e1', variantId: 'v1' })
      sdk.track.flush()

      expect(sdk.options.testMode).toBe(testMode)
      expect(document.cookie.includes('xaiku_test=true')).toBe(testMode)
      expect(sent[0].test).toBe(testMode ? true : undefined)
    })
  })
})
