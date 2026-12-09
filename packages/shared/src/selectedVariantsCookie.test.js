import {
  selectedVariantsCookieKey,
  readSelectedVariantIds,
  syncSelectedVariantsCookie,
} from './selectedVariantsCookie'

const cookieValue = () =>
  document.cookie
    .split('; ')
    .find(part => part.startsWith(`${selectedVariantsCookieKey}=`))
    ?.slice(selectedVariantsCookieKey.length + 1)

describe('selectedVariantsCookie', () => {
  beforeEach(() => {
    document.cookie = `${selectedVariantsCookieKey}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
  })

  it('writes the selected variant of each experiment, and reads it back', () => {
    syncSelectedVariantsCookie({
      e1: { selected: { id: 'a', parts: { headline: 'A' } }, control: { id: 'c' } },
      e2: { selected: { id: 'x' } },
    })

    expect(readSelectedVariantIds(cookieValue())).toEqual({ e1: 'a', e2: 'x' })
  })

  it('writes nothing when no variant is selected yet', () => {
    syncSelectedVariantsCookie(null)

    expect(cookieValue()).toBeUndefined()
  })

  it('reads a missing or broken cookie as no selection', () => {
    expect(readSelectedVariantIds(undefined)).toBeNull()
    expect(readSelectedVariantIds('not json')).toBeNull()
  })
})
