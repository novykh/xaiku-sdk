import { buildSharedCookie, expiresInDays, writeCookie } from './cookies'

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
// The variants already seen in experiments this page did not ask for stay in it.
export const syncSelectedVariantsCookie = (variants, seenVariantIds) => {
  if (typeof document === 'undefined' || !variants) return

  const selectedIds = Object.fromEntries(
    Object.entries(variants)
      .filter(([, variant]) => variant?.selected?.id != null)
      .map(([experimentId, variant]) => [experimentId, variant.selected.id])
  )
  const ids = { ...seenVariantIds, ...selectedIds }

  writeCookie(() =>
    buildSharedCookie(
      selectedVariantsCookieKey,
      encodeURIComponent(JSON.stringify(ids)),
      expiresInDays(daysKept)
    )
  )
}
