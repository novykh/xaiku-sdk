import { makeListeners, makeFnProxy, parsePublicKey, makeStorage, getGuid } from '@xaiku/shared'
import makeClient from './client'

export const defaultOptions = {
  appName: 'xaiku',
  version: 'N/A',
  store: {
    name: 'memory',
    custom: null,
  },
  onReport: null,
}

export default (options = {}, { onListen } = {}) => {
  options = { ...defaultOptions, ...options }

  const { appName, version, pkey, experimentIds, skipClient } = options

  const listeners = makeListeners(onListen)

  let instance = {
    options,
    appName,
    version,
    ...makeFnProxy(listeners.trigger),
    ...listeners,
    pkey,
    experimentIds: experimentIds
      ? Array.isArray(experimentIds)
        ? experimentIds
        : [experimentIds]
      : [],
  }

  instance.storage = makeStorage(instance)
  instance.guid = getGuid(instance)

  instance = { ...instance, ...parsePublicKey(instance) }

  if (!skipClient) instance.client = makeClient(instance)

  instance.destroy = () => {
    if (!instance) return
    instance.client?.destroy?.()
  }

  return instance
}
