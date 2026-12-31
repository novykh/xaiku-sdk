import { storeNames } from '@xaiku/shared'
import makeSdk from './index'

it('an option passed as undefined keeps its default', () => {
  const sdk = makeSdk({
    pkey: 'pk_test_123',
    skipExperiments: true,
    store: undefined,
    framework: undefined,
    appName: undefined,
    version: undefined,
  })

  expect(sdk.storage.name).toBe(storeNames.localStorage)
  expect(sdk.client.getAttributes().framework).toBe('browser')
  expect([sdk.appName, sdk.version]).toEqual(['xaiku', 'N/A'])
  sdk.destroy()
})

it('null and false are kept as given', () => {
  const sdk = makeSdk({
    pkey: 'pk_test_123',
    skipExperiments: true,
    version: null,
    testMode: false,
  })

  expect([sdk.version, sdk.options.testMode]).toEqual([null, false])
  sdk.destroy()
})
