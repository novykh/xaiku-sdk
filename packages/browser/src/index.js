import makeCoreSdk from '@xaiku/core'
import {
  makeTrack,
  makeExperiments,
  makePerformanceObserver,
  isBrowser,
  isTestMode,
  syncTestModeCookie,
  syncSelectedVariantsCookie,
} from '@xaiku/shared'
import makeClient from './client'

const defaultOptions = {
  framework: 'browser',
  store: {
    name: 'localStorage',
    custom: null,
  },
}

export default (options = {}) => {
  let instance = makeCoreSdk({ ...defaultOptions, ...options })
  let parentDestroy = instance.destroy

  if (!isBrowser()) {
    throw new Error(
      `@xaiku ${instance.options.framework} runs only on browsers and expects document to exist.`
    )
  }

  syncTestModeCookie()
  instance.options.testMode = isTestMode()

  instance.pos = makePerformanceObserver(instance.trigger)
  instance.pos.connect()

  instance.on('hide', instance.pos.disconnect)

  if (!instance.options.skipClient) instance.client = makeClient(instance)

  const syncSelectedVariants = variants =>
    instance?.options.variantsCookie &&
    syncSelectedVariantsCookie(variants, instance.options.selectedVariantIds)
  instance.on('variants:select', () => syncSelectedVariants(instance?.getVariants()))
  makeExperiments(instance)
  syncSelectedVariants(instance.options.variants)
  instance.track = makeTrack(instance)

  instance.destroy = () => {
    if (!instance) return
    instance.track?.destroy?.()
    instance.client?.destroy?.()
    instance.pos.disconnect()
    parentDestroy()
    instance = null
  }

  return instance
}
