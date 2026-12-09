export const testModeStorageKey = 'xaiku_test'

export const expiresInDays = days => {
  const date = new Date()
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
  return date.toUTCString()
}

const getDomain = () => window.location.hostname.split('.').slice(-2).join('.')

export const buildCookie = (name, value, expires) =>
  `${name}=${value}; path=/; domain=.${getDomain()}; expires=${expires}; secure; SameSite=Lax`

export const buildTestModeCookie = enabled =>
  enabled
    ? buildCookie(testModeStorageKey, 'true', expiresInDays(7))
    : buildCookie(testModeStorageKey, '', 'Thu, 01 Jan 1970 00:00:00 GMT')

export default (enabled = true) => {
  if (typeof localStorage === 'undefined' || typeof document === 'undefined') return

  if (enabled) {
    localStorage.setItem(testModeStorageKey, 'true')
  } else {
    localStorage.removeItem(testModeStorageKey)
  }

  document.cookie = buildTestModeCookie(enabled)
}
