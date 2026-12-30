import { testModeStorageKey } from './setTestMode'

/** Outside the SDK, use sdk.options.testMode instead. */
export default () => {
  try {
    return (
      typeof localStorage !== 'undefined' && localStorage.getItem(testModeStorageKey) === 'true'
    )
  } catch {
    return false
  }
}
