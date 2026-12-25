/** Outside the SDK, use sdk.options.testMode instead. */
export default () => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('xaiku_test') === 'true'
  } catch {
    return false
  }
}
