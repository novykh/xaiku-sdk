import { buildCookie, expiresInDays, writeCookie } from './setTestMode'

export const selectedVariantsCookieKey = 'xaiku_variants'

const daysKept = 365

export const readSelectedVariantIds = value => {
  if (!value) return null

  try {
    return JSON.parse(decodeURIComponent(value))
    // eslint-disable-next-line no-unused-vars
  } catch (e) {
    return null
  }
}

// A server render cannot read localStorage, so the browser hands the selection over in a cookie.
export const syncSelectedVariantsCookie = variants => {
  if (typeof document === 'undefined' || !variants) return

  const ids = Object.fromEntries(
    Object.entries(variants)
      .filter(([, variant]) => variant?.selected?.id != null)
      .map(([experimentId, variant]) => [experimentId, variant.selected.id])
  )

  writeCookie(() =>
    buildCookie(
      selectedVariantsCookieKey,
      encodeURIComponent(JSON.stringify(ids)),
      expiresInDays(daysKept)
    )
  )
}
