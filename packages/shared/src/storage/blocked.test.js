import makeStorage, { stores, storeNames } from '.'
import setTestMode from '../setTestMode'
import syncTestModeCookie from '../syncTestModeCookie'

const denied = () => {
  throw new DOMException('Access is denied', 'SecurityError')
}

describe.each(['localStorage', 'sessionStorage'])('%s', name => {
  it('falls back to memory when the browser blocks it', () => {
    jest.spyOn(window, name, 'get').mockImplementation(denied)

    expect(makeStorage({ options: { store: { name } } }).name).toBe(storeNames.memory)
  })

  it('does not throw when it is full', () => {
    const store = stores[name]()
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError')
    })

    expect(() => store.set('id', 'abc')).not.toThrow()
  })
})

it('falls back to memory when a custom store throws on every call', () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {})
  const custom = { name: 'custom', supported: true, get: denied, set: denied, delete: denied }

  expect(makeStorage({ options: { store: { name: 'memory', custom } } }).name).toBe(
    storeNames.memory
  )
})

it('test mode does not throw when the browser blocks storage and cookies', () => {
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(denied)
  jest.spyOn(document, 'cookie', 'get').mockImplementation(denied)
  jest.spyOn(document, 'cookie', 'set').mockImplementation(denied)

  expect(() => syncTestModeCookie()).not.toThrow()
  expect(() => setTestMode(true)).not.toThrow()
})
