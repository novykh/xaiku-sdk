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
  const onListen = eventName => instance?.pos?.connectForEvent(eventName)
  let instance = makeCoreSdk(options, { onListen, defaults: defaultOptions })
  let parentDestroy = instance.destroy

  if (!isBrowser()) {
    throw new Error(
      `@xaiku ${instance.options.framework} runs only on browsers and expects document to exist.`
    )
  }

  const { testMode, isRenderedInTestMode } = instance.options
  const chosenTestMode = testMode ?? isTestMode()
  syncTestModeCookie(chosenTestMode)
  // A page the server rendered with drafts counts as test, even once the flag is off
  instance.options.testMode = chosenTestMode || !!isRenderedInTestMode

  instance.pos = makePerformanceObserver(instance.trigger)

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
