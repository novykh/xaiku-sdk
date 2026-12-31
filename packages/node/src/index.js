import makeCoreSdk from '@xaiku/core'
import { makeExperiments, isBrowser } from '@xaiku/shared'
import makeClient from './client'

const defaultOptions = {
  framework: 'node',
  requestTimeout: 5000,
  store: {
    name: 'memory',
    custom: null,
  },
}

export default async (options = {}) => {
  let instance = makeCoreSdk(options, { defaults: defaultOptions })
  let parentDestroy = instance.destroy

  if (isBrowser()) {
    throw new Error(
      `@xaiku ${instance.options.framework} runs only on Node.js/server environments.`
    )
  }

  if (!instance.options.skipClient) instance.client = makeClient(instance)

  await makeExperiments(instance)

  instance.destroy = () => {
    if (!instance) return
    instance.client?.destroy?.()
    parentDestroy()
    instance = null
  }

  return instance
}
