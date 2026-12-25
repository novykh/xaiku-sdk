import getCookieDomain from './cookieDomain'

export const testModeStorageKey = 'xaiku_test'

export const expiresInDays = days => {
  const date = new Date()
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
  return date.toUTCString()
}

export const buildCookie = (name, value, expires) => {
  const domain = getCookieDomain()

  return [
    `${name}=${value}`,
    'path=/',
    domain && `domain=.${domain}`,
    `expires=${expires}`,
    // A page on http, such as localhost, cannot store a secure cookie
    window.location.protocol === 'https:' && 'secure',
    'SameSite=Lax',
  ]
    .filter(Boolean)
    .join('; ')
}

// Touching document.cookie throws in a sandboxed iframe
export const writeCookie = build => {
  try {
    document.cookie = build()
  } catch {
    // The page works without the cookie
  }
}

export const buildTestModeCookie = enabled =>
  enabled
    ? buildCookie(testModeStorageKey, 'true', expiresInDays(7))
    : buildCookie(testModeStorageKey, '', 'Thu, 01 Jan 1970 00:00:00 GMT')

export default (enabled = true) => {
  if (typeof document === 'undefined') return

  try {
    if (enabled) {
      localStorage.setItem(testModeStorageKey, 'true')
    } else {
      localStorage.removeItem(testModeStorageKey)
    }
  } catch {
    // Blocked storage: the cookie alone still reaches server renders
  }

  writeCookie(() => buildTestModeCookie(enabled))
}
