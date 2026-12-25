import isTestMode from './isTestMode'
import { buildTestModeCookie, writeCookie } from './setTestMode'

export default () => {
  if (typeof document === 'undefined') return

  writeCookie(() => buildTestModeCookie(isTestMode()))
}
