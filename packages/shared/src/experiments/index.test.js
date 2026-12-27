import makeListeners from '~/listeners'
import makeStorage from '~/storage'
import makeExperiments from '.'

const makeTestSdk = options => {
  const sdk = {
    options: { store: { name: 'memory' }, ...options },
    apiUrl: 'https://api.example.com',
    pkey: 'pk',
    guid: 'guid-1',
    experimentIds: [],
    ...makeListeners(),
  }
  sdk.storage = makeStorage(sdk)
  return sdk
}

describe('experiments', () => {
  let sdk

  afterEach(() => {
    sdk.storage.delete('__xaiku__experiments__')
    sdk.storage.delete('__xaiku__variants__')
    sdk.storage.delete('__xaiku__seen_variants__')
  })

  it('a variants:select listener can read the selected variant through the sdk', async () => {
    sdk = makeTestSdk({ skipExperiments: true })
    await makeExperiments(sdk)
    const seen = []
    sdk.on('variants:select', () => seen.push(sdk.getVariantId('e1')))
    sdk.selectVariants({ e1: [{ id: 'v1', weight: 5, control: true }] })
    expect(seen).toEqual(['v1'])
  })

  describe('getExperiments', () => {
    const stored = { e1: [{ id: 'old', weight: 5 }] }

    const makeWithStored = async () => {
      sdk = makeTestSdk({ skipExperiments: true })
      await makeExperiments(sdk)
      sdk.storage.set('__xaiku__experiments__', stored)
    }

    it('fetches even when storage already holds experiments', async () => {
      await makeWithStored()
      const fresh = { e1: [{ id: 'new', weight: 5 }] }
      fetch.mockResponseOnce(JSON.stringify({ experiments: fresh }))
      const fetched = jest.fn()
      sdk.on('experiments:fetched', fetched)

      await expect(sdk.getExperiments()).resolves.toEqual(fresh)
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(fetched).toHaveBeenCalledWith(fresh)
      expect(sdk.getVariantId('e1')).toBe('new')
    })

    it('falls back to the stored copy when the fetch fails', async () => {
      await makeWithStored()
      fetch.mockRejectOnce(new Error('down'))
      jest.spyOn(console, 'error').mockImplementation(() => {})

      await expect(sdk.getExperiments()).resolves.toEqual(stored)
      expect(sdk.getVariantId('e1')).toBe('old')
    })

    it('an empty response clears stale experiments', async () => {
      await makeWithStored()
      fetch.mockResponseOnce(JSON.stringify({ experiments: {} }))

      await expect(sdk.getExperiments()).resolves.toEqual({})
      expect(sdk.getVariantId('e1')).toBeNull()
    })

    it('options.experiments are served without a request', async () => {
      const given = { e1: [{ id: 'v1', weight: 5 }] }
      sdk = makeTestSdk({ skipExperiments: true, experiments: given })
      await makeExperiments(sdk)

      await expect(sdk.getExperiments()).resolves.toEqual(given)
      expect(fetch).not.toHaveBeenCalled()
    })
  })

  describe('when a fetch brings new weights', () => {
    const before = {
      e1: [
        { id: 'a', weight: 100, parts: { headline: 'old a' } },
        { id: 'b', weight: 1, parts: { headline: 'old b' } },
      ],
    }
    const after = {
      e1: [
        { id: 'a', weight: 1, parts: { headline: 'new a' } },
        { id: 'b', weight: 100, parts: { headline: 'new b' } },
      ],
    }

    const makeFetched = async experiments => {
      sdk = makeTestSdk({ skipExperiments: true })
      await makeExperiments(sdk)
      sdk.trigger('experiments:fetched', experiments)
    }

    it('a new visitor follows the new weights', async () => {
      await makeFetched(after)
      expect(sdk.getVariantId('e1')).toBe('b')
    })

    it('a returning visitor keeps their variant, with its latest text', async () => {
      await makeFetched(before)
      expect(sdk.getVariantId('e1')).toBe('a')

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('a')
      expect(sdk.getVariantText('e1', 'headline')).toBe('new a')
    })

    it('a variant stored by an earlier page load is kept', async () => {
      sdk = makeTestSdk({ skipExperiments: true })
      sdk.storage.set('__xaiku__variants__', { e1: { selected: before.e1[0] } })
      await makeExperiments(sdk)

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('a')
    })

    it('a visitor whose earlier variant is passed in, as on a server render, keeps it', async () => {
      sdk = makeTestSdk({ skipExperiments: true, selectedVariantIds: { e1: 'a' } })
      await makeExperiments(sdk)

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('a')
      expect(sdk.getVariantText('e1', 'headline')).toBe('new a')
    })

    it('a passed-in variant that is no longer served is replaced', async () => {
      sdk = makeTestSdk({ skipExperiments: true, selectedVariantIds: { e1: 'gone' } })
      await makeExperiments(sdk)

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('b')
    })

    it('a passed-in variant wins over one this browser stored earlier', async () => {
      sdk = makeTestSdk({ skipExperiments: true, selectedVariantIds: { e1: 'a' } })
      sdk.storage.set('__xaiku__variants__', { e1: { selected: after.e1[1] } })
      await makeExperiments(sdk)

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('a')
    })

    it('a variant given during this page load wins over the passed-in one', async () => {
      sdk = makeTestSdk({ skipExperiments: true, selectedVariantIds: { e1: 'a' } })
      await makeExperiments(sdk)
      sdk.trigger('experiments:fetched', { e1: [after.e1[1]] })
      expect(sdk.getVariantId('e1')).toBe('b')

      sdk.trigger('experiments:fetched', before)

      expect(sdk.getVariantId('e1')).toBe('b')
    })

    it('a stored variant is kept when the passed-in one is no longer served', async () => {
      sdk = makeTestSdk({ skipExperiments: true, selectedVariantIds: { e1: 'gone' } })
      sdk.storage.set('__xaiku__variants__', { e1: { selected: before.e1[0] } })
      await makeExperiments(sdk)

      sdk.trigger('experiments:fetched', after)

      expect(sdk.getVariantId('e1')).toBe('a')
    })

    it('a visitor whose variant is no longer served gets a new one', async () => {
      await makeFetched(before)

      sdk.trigger('experiments:fetched', { e1: [after.e1[1]] })

      expect(sdk.getVariantId('e1')).toBe('b')
    })

    it('the control follows the latest fetch', async () => {
      await makeFetched(before)

      sdk.trigger('experiments:fetched', {
        e1: [after.e1[0], { ...after.e1[1], control: true }],
      })

      expect(sdk.getVariant('e1', { control: true }).id).toBe('b')
    })
  })
})
