/**
 * @jest-environment-options {"url": "http://localhost/"}
 */
import setTestMode from './setTestMode'
import { readSelectedVariantIds, syncSelectedVariantsCookie } from './selectedVariantsCookie'

const cookieValue = name =>
  document.cookie
    .split('; ')
    .find(part => part.startsWith(`${name}=`))
    ?.slice(name.length + 1)

describe('cookies on http://localhost/', () => {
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

  it('leaves no cookie of its own behind', () => {
    expect(document.cookie).not.toContain('_xaiku_domain_')
  })
})
