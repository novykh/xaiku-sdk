import makeSdk from '.'

const guidA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const guidB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'

const experiments = {
  e1: [
    { id: 'v1', weight: 5, control: true, parts: { headline: 'One' } },
    { id: 'v2', weight: 5, parts: { headline: 'Two' } },
  ],
}

const respondWith = body =>
  jest
    .spyOn(global, 'fetch')
    .mockImplementation(async () => new Response(JSON.stringify({ experiments: body })))

const makeRequestSdk = options => makeSdk({ pkey: 'pk_test_123', skipClient: true, ...options })

describe('one server SDK per request', () => {
  it('leaves no process listeners behind once a request destroys its SDK', async () => {
    respondWith(experiments)
    const listeners = () => [
      process.listenerCount('uncaughtException'),
      process.listenerCount('unhandledRejection'),
    ]
    const before = listeners()

    const sdk = await makeRequestSdk({ skipClient: false })
    expect(listeners()).not.toEqual(before)

    sdk.destroy()
    expect(listeners()).toEqual(before)
    expect(() => sdk.destroy()).not.toThrow()
  })

  it('each request keeps its own guid', async () => {
    respondWith(experiments)

    const first = await makeRequestSdk({ guid: guidA })
    const second = await makeRequestSdk({ guid: guidB })

    expect(first.guid).toBe(guidA)
    expect(second.guid).toBe(guidB)
  })

  it('a visitor does not inherit the variant an earlier visitor was given', async () => {
    respondWith(experiments)

    const first = await makeRequestSdk({ guid: guidA, selectedVariantIds: { e1: 'v1' } })
    const second = await makeRequestSdk({ guid: guidB, selectedVariantIds: { e1: 'v2' } })

    expect(first.getVariantId('e1')).toBe('v1')
    expect(second.getVariantId('e1')).toBe('v2')
    expect(second.getVariantText('e1', 'headline')).toBe('Two')
  })

  it('a request does not read experiments or variants another request stored', async () => {
    respondWith(experiments)
    const first = await makeRequestSdk({ guid: guidA })
    expect(first.getVariantId('e1')).not.toBeNull()

    const second = await makeRequestSdk({ guid: guidB, skipExperiments: true })
    expect(second.getVariants()).toBeNull()

    jest.spyOn(console, 'error').mockImplementation(() => {})
    global.fetch.mockImplementation(async () => {
      throw new Error('down')
    })

    await expect(second.getExperiments()).resolves.toEqual({})
    expect(second.getVariantId('e1')).toBeNull()
  })

  // Variants are chosen from the guid and the cookies alone. Nothing about who is asking,
  // such as a user agent, is read: a crawler and a person are bucketed the same way.
  it('a visitor without cookies is bucketed by a random guid on every request', async () => {
    respondWith(experiments)

    const sdks = await Promise.all(Array.from({ length: 40 }, () => makeRequestSdk()))

    expect(new Set(sdks.map(sdk => sdk.guid)).size).toBe(40)
    expect(new Set(sdks.map(sdk => sdk.getVariantId('e1')))).toEqual(new Set(['v1', 'v2']))
  })
})
