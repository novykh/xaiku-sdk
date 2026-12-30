import init from '..'

const clientWith = options => init({ pkey: 'pk_123', ...options }).client

describe('the ids of your own users', () => {
  it.each([
    [42, '42'],
    [0, '0'],
    ['u_1', 'u_1'],
    [undefined, ''],
    [null, ''],
    [false, ''],
  ])('are text when given as %p', (id, text) => {
    const passed = clientWith({ userId: id, orgId: id })
    const set = clientWith()
    set.setAttributes({ userId: id, orgId: () => id })

    expect(passed.getAttributes()).toMatchObject({ userId: text, orgId: text })
    expect(set.getAttributes()).toMatchObject({ userId: text, orgId: text })
  })

  it('leaves other attributes as they are', () => {
    const client = clientWith()
    client.setAttribute('windowDimensions', [1024, 768])

    expect(client.getAttribute('windowDimensions')).toEqual([1024, 768])
  })
})
