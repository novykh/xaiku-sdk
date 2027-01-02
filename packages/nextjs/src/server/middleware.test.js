import { cookies } from 'next/headers'
import xaikuMiddleware from './middleware'

jest.mock('next/headers', () => ({ cookies: jest.fn() }))

const guid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

const requestWith = jar =>
  cookies.mockResolvedValue({
    get: name => (name in jar ? { value: jar[name] } : undefined),
    set: jest.fn(),
  })

describe('xaikuMiddleware', () => {
  it('sends the guid cookie to the browser and to the render of the same request', async () => {
    requestWith({})

    const response = await xaikuMiddleware(undefined, { pkey: 'pk_test_123' })
    const created = response.cookies.get('__xaiku__guid__').value

    expect(created).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(response.headers.get('set-cookie')).toContain(`__xaiku__guid__=${created}; Path=/`)
    expect(response.headers.get('x-middleware-set-cookie')).toBe(response.headers.get('set-cookie'))
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('keeps the guid a visitor already has', async () => {
    requestWith({ __xaiku__guid__: guid })

    const response = await xaikuMiddleware(undefined, { pkey: 'pk_test_123' })

    expect(response.cookies.get('__xaiku__guid__').value).toBe(guid)
  })

  it('keeps the cookie for 365 days after the last visit', async () => {
    const oneYearInSeconds = 365 * 24 * 60 * 60

    for (const jar of [{}, { __xaiku__guid__: guid }]) {
      requestWith(jar)
      const response = await xaikuMiddleware(undefined, { pkey: 'pk_test_123' })

      expect(response.cookies.get('__xaiku__guid__').maxAge).toBe(oneYearInSeconds)
      expect(response.headers.get('set-cookie')).toContain(`Max-Age=${oneYearInSeconds}`)
    }
  })

  it('gives two visitors in one process two guids', async () => {
    requestWith({})
    const first = await xaikuMiddleware(undefined, { pkey: 'pk_test_123' })
    const second = await xaikuMiddleware(undefined, { pkey: 'pk_test_123' })

    expect(second.cookies.get('__xaiku__guid__').value).not.toBe(
      first.cookies.get('__xaiku__guid__').value
    )
  })

  it('sets no cookie on a server action, because Next would refresh the whole page', async () => {
    requestWith({ __xaiku__guid__: guid })
    const request = new Request('https://example.com/', {
      method: 'POST',
      headers: { 'next-action': '40c0ffee' },
    })

    const response = await xaikuMiddleware(request, { pkey: 'pk_test_123' })

    expect(response.cookies.getAll()).toEqual([])
    expect(response.headers.get('x-middleware-set-cookie')).toBeNull()
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('sets no cookie when there is no guid to set', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    requestWith({})

    const response = await xaikuMiddleware(undefined, { pkey: 'not-a-key' })

    expect(response.cookies.getAll()).toEqual([])
    expect(response.headers.get('x-middleware-set-cookie')).toBeNull()
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })
})
