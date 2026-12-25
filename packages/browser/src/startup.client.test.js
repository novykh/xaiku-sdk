import init from '.'

const original = global.PerformanceObserver

afterEach(() => {
  global.PerformanceObserver = original
})

describe('starting on a page that blocks features', () => {
  it.each([undefined, { name: 'memory' }])('starts when storage is blocked, store %p', store => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError')
    })

    const sdk = init({ pkey: 'pk_test_123', skipExperiments: true, ...(store && { store }) })

    expect(sdk.guid).toEqual(expect.any(String))
    expect(sdk.options.testMode).toBe(false)
    expect(() => sdk.destroy()).not.toThrow()
  })

  it('starts and shuts down without PerformanceObserver', () => {
    delete global.PerformanceObserver

    const sdk = init({ pkey: 'pk_test_123', skipExperiments: true })

    expect(() => sdk.destroy()).not.toThrow()
  })
})
