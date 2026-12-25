/** @jest-environment node */
import makeMemoryStore from './memory'

describe('Memory store on a server', () => {
  test('each instance keeps its own values, so one request never reads another', () => {
    const first = makeMemoryStore()
    const second = makeMemoryStore()

    first.set('guid', 'visitor-1')

    expect(first.get('guid')).toEqual('visitor-1')
    expect(second.get('guid')).toBeUndefined()

    second.set('guid', 'visitor-2')
    first.delete('guid')

    expect(second.get('guid')).toEqual('visitor-2')
  })
})
