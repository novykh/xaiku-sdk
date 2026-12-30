import init from '.'

const start = () => init({ pkey: 'pk_test_123', skipExperiments: true })

const showTab = state => {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
  document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))
}

afterEach(() => {
  delete document.visibilityState
  jest.restoreAllMocks()
})

describe('hide', () => {
  it('fires when the tab is hidden, not when it comes back', () => {
    const sdk = start()
    const onHide = jest.fn()
    sdk.on('hide', onHide)

    showTab('hidden')
    expect(onHide).toHaveBeenCalledTimes(1)

    showTab('visible')
    expect(onHide).toHaveBeenCalledTimes(1)

    window.dispatchEvent(new Event('pagehide'))
    expect(onHide).toHaveBeenCalledTimes(2)
    sdk.destroy()
  })
})

describe('click', () => {
  it('fires for a click, not for typing', () => {
    const sdk = start()
    const onClick = jest.fn()
    sdk.on('click', onClick)

    document.body.dispatchEvent(new Event('keypress', { bubbles: true }))
    expect(onClick).not.toHaveBeenCalled()

    document.body.dispatchEvent(new Event('click', { bubbles: true }))
    expect(onClick).toHaveBeenCalledTimes(1)
    sdk.destroy()
  })
})

describe('destroy', () => {
  it('removes every listener it added to the window', () => {
    const active = []
    const { addEventListener, removeEventListener } = window
    jest.spyOn(window, 'addEventListener').mockImplementation((type, handler, options) => {
      active.push({ type, handler })
      return addEventListener.call(window, type, handler, options)
    })
    jest.spyOn(window, 'removeEventListener').mockImplementation((type, handler, options) => {
      const index = active.findIndex(item => item.type === type && item.handler === handler)
      if (index >= 0) active.splice(index, 1)
      return removeEventListener.call(window, type, handler, options)
    })

    start().destroy()

    expect(active.map(({ type }) => type)).toEqual([])
  })

  it('gives the page its own history functions back', () => {
    const { pushState, replaceState } = window.history

    const sdk = start()
    expect(window.history.pushState).not.toBe(pushState)
    sdk.destroy()

    expect(window.history.pushState).toBe(pushState)
    expect(window.history.replaceState).toBe(replaceState)
  })

  it('leaves a wrapper that someone else put on top', () => {
    const { pushState } = window.history
    const sdk = start()
    const wrapped = window.history.pushState
    const other = (...args) => wrapped.apply(window.history, args)
    window.history.pushState = other

    sdk.destroy()

    expect(window.history.pushState).toBe(other)
    window.history.pushState({}, '', '/after-destroy')
    expect(window.location.pathname).toBe('/after-destroy')
    window.history.pushState = pushState
  })

  it('lets a later SDK watch history again', () => {
    start().destroy()
    const sdk = start()
    const onPush = jest.fn()
    sdk.on('history-pushState-start', onPush)

    window.history.pushState({}, '', '/second')

    expect(onPush).toHaveBeenCalledTimes(1)
    sdk.destroy()
  })
})

describe('navigation on the page', () => {
  it('goes through when a listener throws', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    const sdk = start()
    sdk.on('history-pushState-start', () => {
      throw new Error('listener failed')
    })

    expect(() => window.history.pushState({}, '', '/next')).not.toThrow()

    expect(window.location.pathname).toBe('/next')
    sdk.destroy()
  })

  it('still reports the browser error to the page', () => {
    const sdk = start()

    expect(() => window.history.pushState({}, '', 'https://other.example/')).toThrow()

    sdk.destroy()
  })
})
