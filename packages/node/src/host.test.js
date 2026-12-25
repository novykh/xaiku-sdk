import { EventEmitter } from 'events'
import makeSdk from '.'

const respond = () =>
  jest
    .spyOn(global, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify({ experiments: {} })))

describe('the server that hosts the SDK', () => {
  it('keeps its own handling of uncaught errors', async () => {
    respond()
    const listeners = () => [
      process.listenerCount('uncaughtException'),
      process.listenerCount('unhandledRejection'),
    ]
    const before = listeners()

    await makeSdk({ pkey: 'pk_test_123' })

    expect(listeners()).toEqual(before)
  })

  it('is not held up when the API does not answer', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    jest
      .spyOn(global, 'fetch')
      .mockImplementation(
        (url, { signal }) =>
          new Promise((resolve, reject) =>
            signal?.addEventListener('abort', () => reject(signal.reason))
          )
      )

    const sdk = await makeSdk({ pkey: 'pk_test_123', skipClient: true, requestTimeout: 20 })

    expect(sdk.getVariantText('e1', 'headline')).toBeNull()
  }, 1000)

  it('waits five seconds for the API unless told otherwise', async () => {
    respond()
    const sdk = await makeSdk({ pkey: 'pk_test_123', skipClient: true })

    expect(sdk.options.requestTimeout).toBe(5000)
  })

  it('does not throw when a response finishes after the SDK was destroyed', async () => {
    respond()
    jest.spyOn(console, 'log').mockImplementation(() => {})
    const sdk = await makeSdk({ pkey: 'pk_test_123' })
    const res = new EventEmitter()
    sdk.client.captureRequestData({ headers: {} }, res)
    sdk.destroy()

    expect(() => res.emit('finish')).not.toThrow()
  })
})
