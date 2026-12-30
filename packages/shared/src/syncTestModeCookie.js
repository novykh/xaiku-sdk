import isTestMode from './isTestMode'
import { writeCookie } from './cookies'
import { buildTestModeCookie } from './setTestMode'

export default (testMode = isTestMode()) => {
  if (typeof document === 'undefined') return

  writeCookie(() => buildTestModeCookie(testMode))
}
