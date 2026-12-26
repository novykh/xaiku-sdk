import makeListeners, { unregister } from '~/listeners'

describe('makeListeners', () => {
  let listeners

  beforeEach(() => {
    listeners = makeListeners()
  })

  test('should register and trigger an event once', () => {
    const handler = jest.fn()
    listeners.once('testEvent', handler)
    listeners.trigger('testEvent', 'arg1', 'arg2')
    listeners.trigger('testEvent', 'arg1', 'arg2')

    expect(handler).toHaveBeenCalledTimes(1)
  })

  test('should keep other handlers after a once handler ran', () => {
    const onceHandler = jest.fn()
    const handler = jest.fn()
    listeners.on('testEvent', handler)
    listeners.once('testEvent', onceHandler)
    listeners.trigger('testEvent')
    listeners.trigger('testEvent')

    expect(onceHandler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledTimes(2)
  })

  test('should trigger handlers registered after a once handler ran', () => {
    const handler = jest.fn()
    listeners.once('testEvent', jest.fn())
    listeners.trigger('testEvent')
    listeners.on('testEvent', handler)
    listeners.trigger('testEvent')

    expect(handler).toHaveBeenCalledTimes(1)
  })

  test('should run the other handlers when one throws', () => {
    const error = new Error('handler failed')
    const report = jest.spyOn(console, 'error').mockImplementation(() => {})
    const handler = jest.fn()
    listeners.on('testEvent', () => {
      throw error
    })
    listeners.on('testEvent', handler)

    expect(() => listeners.trigger('testEvent', 'arg1')).not.toThrow()

    expect(handler).toHaveBeenCalledWith('arg1')
    expect(report).toHaveBeenCalledWith(error)
    report.mockRestore()
  })

  test('should unregister an once event handler', () => {
    const handler = jest.fn()
    const off = listeners.once('testEvent', handler)
    off()
    listeners.trigger('testEvent', 'arg1', 'arg2')
    listeners.trigger('testEvent', 'arg1', 'arg2')

    expect(handler).toHaveBeenCalledTimes(0)
  })

  test('should register and trigger an event', () => {
    const handler = jest.fn()
    listeners.on('testEvent', handler).on('testEvent2', handler)
    listeners.trigger('testEvent', 'arg1', 'arg2')
    listeners.trigger('testEvent', 'arg1', 'arg2')
    listeners.trigger('testEvent2', 'arg1', 'arg2')

    expect(handler).toHaveBeenCalledWith('arg1', 'arg2')
    expect(handler).toHaveBeenCalledTimes(3)
  })

  test('should unregister an event handler', () => {
    const handler = jest.fn()
    const off = listeners.on('testEvent', handler)
    off()
    listeners.trigger('testEvent', 'arg1', 'arg2')
    listeners.trigger('testEvent2', 'arg1', 'arg2')

    expect(handler).not.toHaveBeenCalled()
  })

  test('should unregister all event handlers', () => {
    const handler1 = jest.fn()
    const handler2 = jest.fn()
    listeners.on('testEvent', handler1)
    listeners.on('testEvent', handler2)
    listeners.offAll()
    listeners.trigger('testEvent', 'arg1', 'arg2')

    expect(handler1).not.toHaveBeenCalled()
    expect(handler2).not.toHaveBeenCalled()
  })

  test('should unregister multiple handlers using unregister function', () => {
    const handler1 = jest.fn()
    const handler2 = jest.fn()
    const off1 = listeners.on('testEvent', handler1)
    const off2 = listeners.on('testEvent', handler2)
    const unregisterAll = unregister(off1, off2)
    unregisterAll()
    listeners.trigger('testEvent', 'arg1', 'arg2')

    expect(handler1).not.toHaveBeenCalled()
    expect(handler2).not.toHaveBeenCalled()
  })
})
