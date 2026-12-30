import { getDataFromLocale } from '@xaiku/shared'
import makeWindowContext from './makeWindowContext'
import proxyHistory from './proxyHistory'

export default sdk => {
  let client = sdk.client
  let parentDestroy = client.destroy

  const windowContext = makeWindowContext(sdk)

  proxyHistory(sdk)

  const locale = getDataFromLocale()

  client.setAttributes({
    domain: window.location.hostname,
    userAgent: navigator.userAgent,
    webdriver: navigator.webdriver,
    windowDimensions: [self.innerWidth, self.innerHeight],
    screenResolution: `${window.screen.width}x${window.screen.height}`,
    country: sdk.options.country || locale.country,
    language: sdk.options.language || locale.language,
  })

  client.destroy = () => {
    if (!client) return
    windowContext.destroy()
    sdk.unproxy()
    parentDestroy()
    client = null
    parentDestroy = null
  }

  return client
}
