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

    it('knows whether xaiku answered, also when no experiment is running', async () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      sdk = makeTestSdk({ skipExperiments: true })
      await makeExperiments(sdk)
      expect(sdk.hasFetchedExperiments()).toBe(false)

      fetch.mockRejectOnce(new Error('down'))
      await sdk.getExperiments()
      expect(sdk.hasFetchedExperiments()).toBe(false)

      fetch.mockResponseOnce(JSON.stringify({ experiments: {} }))
      await sdk.getExperiments()
      expect(sdk.hasFetchedExperiments()).toBe(true)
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

it('asking for one experiment later keeps what the page already shows of the others', async () => {
  const running = {
    a: [{ id: 'va', weight: 5, control: true }],
    b: [{ id: 'vb', weight: 5, control: true }],
  }
  fetch.mockResponse(async request => {
    const ids = (request.headers.get('X-experiment-ids') || 'a')
      .split(',')
      .filter(id => running[id])
    return JSON.stringify({ experiments: Object.fromEntries(ids.map(id => [id, running[id]])) })
  })
  const sdk = makeTestSdk({})
  await makeExperiments(sdk)
  const selected = []
  sdk.on('variants:select', ({ selected: { id } }) => selected.push(id))

  await sdk.getExperiments(['b'])
  expect(sdk.getVariant('a')?.id).toBe('va')
  expect(sdk.getVariant('b')?.id).toBe('vb')
  expect(selected).toEqual(['vb'])

  delete running.a
  await sdk.getExperiments(['a'])
  expect(sdk.getVariant('a')).toBeNull()
  expect(sdk.getVariant('b')?.id).toBe('vb')

  await sdk.getExperiments()
  expect(sdk.getVariant('b')).toBeNull()
})

describe('what the page shows while it asks again', () => {
  const variantsOf = id => [{ id: `v${id}`, weight: 5, control: true }]
  const answer = (...ids) =>
    JSON.stringify({ experiments: Object.fromEntries(ids.map(id => [id, variantsOf(id)])) })
  const shown = sdk => ['a', 'b'].filter(id => sdk.getVariant(id))

  const makeShowing = async () => {
    fetch.mockResponse(answer('a', 'b'))
    const sdk = makeTestSdk({})
    await makeExperiments(sdk)
    expect(shown(sdk)).toEqual(['a', 'b'])
    return sdk
  }

  it.each([[['a']], [undefined]])('keeps all of it when asking for %j fails', async ids => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const sdk = await makeShowing()
    fetch.mockResponse(answer('b'))
    await sdk.getExperiments(['b'])
    fetch.mockReject(new Error('down'))
    await sdk.getExperiments(ids)
    expect(shown(sdk)).toEqual(['a', 'b'])
    console.error.mockRestore()
  })

  it('keeps both when two requests answer in the other order', async () => {
    const sdk = await makeShowing()
    const waiting = []
    fetch.mockResponse(() => new Promise(resolve => waiting.push(resolve)))
    const requests = [sdk.getExperiments(['a']), sdk.getExperiments(['b'])]
    waiting[1](answer('b'))
    await requests[1]
    waiting[0](answer('a'))
    await requests[0]
    expect(shown(sdk)).toEqual(['a', 'b'])
  })

  it('drops an ended experiment asked for by a number', async () => {
    fetch.mockResponse(JSON.stringify({ experiments: { 1: variantsOf(1) } }))
    const sdk = makeTestSdk({})
    await makeExperiments(sdk)
    fetch.mockResponse(JSON.stringify({ experiments: {} }))
    await sdk.getExperiments([1])
    expect(sdk.getVariant('1')).toBeNull()
  })
})
