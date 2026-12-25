/**
 * @jest-environment-options {"url": "https://www.example.co.uk/"}
 */
import makeCookieStore from '~/storage/cookie'
import setTestMode from './setTestMode'
import { readSelectedVariantIds, syncSelectedVariantsCookie } from './selectedVariantsCookie'

const cookieValue = name =>
  document.cookie
    .split('; ')
    .find(part => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)

describe('cookies on https://www.example.co.uk/', () => {
  it('keeps the selected variants', () => {
    syncSelectedVariantsCookie({ e1: { selected: { id: 'a' } } })

    expect(readSelectedVariantIds(cookieValue('xaiku_variants'))).toEqual({ e1: 'a' })
  })

  it('turns test mode on and off', () => {
    setTestMode(true)
    expect(cookieValue('xaiku_test')).toBe('true')

    setTestMode(false)
    expect(cookieValue('xaiku_test')).toBeUndefined()
  })

  it('keeps what a cross-subdomain cookie store saves', () => {
    const store = makeCookieStore({
      options: { store: { crossSubdomain: true, secure: true, expiresAfterDays: 7 } },
    })
    store.set('id', 'abc')

    expect(store.supported).toBe(true)
    expect(store.get('id')).toBe('abc')
  })

  it('leaves no cookie of its own behind', () => {
    expect(document.cookie).not.toContain('_xaiku_domain_')
  })
})
