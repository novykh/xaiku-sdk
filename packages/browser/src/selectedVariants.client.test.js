import { readSelectedVariantIds } from '@xaiku/shared'
import init from '.'

const variants = [
  { id: 'a', weight: 0, control: true, parts: {} },
  { id: 'b', weight: 100, parts: {} },
]

const respond = body => ({
  ok: true,
  status: 200,
  headers: new Map([['content-type', 'application/json']]),
  json: async () => body,
  text: async () => JSON.stringify(body),
})

const settled = () => new Promise(resolve => setTimeout(resolve, 60))

// What a server render passes to the browser when the server itself could not fetch
describe('a visitor whose earlier variants come from the server', () => {
  let sdk
  let isDown

  const cookie = () =>
    readSelectedVariantIds(document.cookie.match(/(?:^|; )xaiku_variants=([^;]*)/)?.[1])

  const start = options => {
    sdk = init({
      pkey: 'pk_test_123',
      experimentIds: ['e1'],
      variantsCookie: true,
      selectedVariantIds: { e1: 'a', e2: 'a' },
      ...options,
    })
  }

  beforeEach(() => {
    localStorage.clear()
    document.cookie = `xaiku_variants=${encodeURIComponent('{"e1":"a","e2":"a"}')}; path=/; domain=.xaiku.com; secure`
    isDown = false
    navigator.sendBeacon = () => true
    global.fetch = jest.fn(async url => {
      if (String(url).includes('/analytics')) return respond({})
      if (isDown) throw new Error('down')
      return respond({ experiments: { e1: variants } })
    })
  })

  afterEach(() => {
    sdk.destroy()
    delete navigator.sendBeacon
    delete global.fetch
  })

  it('keeps them, and those of experiments this page did not ask for', async () => {
    start()
    await settled()

    expect(sdk.getVariantId('e1')).toBe('a')
    expect(cookie()).toEqual({ e1: 'a', e2: 'a' })
  })

  it('does not let an older stored variant into the cookie when the browser cannot fetch either', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    localStorage.setItem('__xaiku__variants__', JSON.stringify({ e1: { selected: { id: 'b' } } }))
    isDown = true
    start()
    await settled()

    expect(cookie()).toEqual({ e1: 'a', e2: 'a' })
  })

  it('writes the variants the server gave as soon as it starts', () => {
    start({
      variants: { e1: { selected: { id: 'b' } } },
      skipExperiments: true,
      selectedVariantIds: undefined,
    })

    expect(cookie()).toEqual({ e1: 'b' })
  })
})

describe('a tester who turns test mode off', () => {
  let sdk
  let isDown
  let sent

  const start = () => {
    sdk = init({
      pkey: 'pk_test_123',
      experimentIds: ['e1'],
      onReport: events => sent.push(...events),
    })
  }

  beforeEach(async () => {
    localStorage.clear()
    localStorage.setItem('xaiku_test', 'true')
    sent = []
    isDown = false
    navigator.sendBeacon = () => true
    global.fetch = jest.fn(async (url, { headers } = {}) => {
      if (String(url).includes('/analytics')) return respond({})
      if (isDown) throw new Error('down')
      return respond({ experiments: headers['X-xaiku-test'] ? { e1: variants } : {} })
    })
    start()
    await settled()
    expect(sdk.getVariantId('e1')).toBe('b')
    sdk.destroy()
    localStorage.removeItem('xaiku_test')
    sent = []
  })

  afterEach(() => {
    sdk.destroy()
    delete navigator.sendBeacon
    delete global.fetch
  })

  it('sees no stored draft when xaiku does not answer', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    isDown = true
    start()
    await settled()
    expect(sdk.getVariant('e1')).toBeNull()
    expect(sdk.track.events.trackView({ experimentId: 'e1' })).toBe(false)
  })

  it('has no conversion credited to a draft before xaiku answers', async () => {
    start()
    sdk.track.events.trackConversion({ experimentId: 'e1' })
    await settled()
    sdk.track.flush()
    expect(sent.filter(({ eventName }) => eventName === 'conversion')).toHaveLength(1)
    expect(sent.some(({ variantId }) => variantId === 'b')).toBe(false)
  })
})
