import { buildSharedCookie, expiresInDays, writeCookie } from './cookies'

export const testModeStorageKey = 'xaiku_test'

export const buildTestModeCookie = enabled =>
  enabled
    ? buildSharedCookie(testModeStorageKey, 'true', expiresInDays(7))
    : buildSharedCookie(testModeStorageKey, '', 'Thu, 01 Jan 1970 00:00:00 GMT')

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
