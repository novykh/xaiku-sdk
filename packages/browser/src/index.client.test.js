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

  describe('testMode', () => {
    afterEach(() => {
      localStorage.clear()
    })

    it('sets sdk.options.testMode from localStorage', () => {
      localStorage.setItem('xaiku_test', 'true')
      const sdk = init({ pkey: 'pk_test_123', experimentIds: ['experimentId'] })
      expect(sdk.options.testMode).toBe(true)
    })

    it('does not set sdk.options.testMode when localStorage has no xaiku_test', () => {
      const sdk = init({ pkey: 'pk_test_123', experimentIds: ['experimentId'] })
      expect(sdk.options.testMode).toBeFalsy()
    })
  })
})
