import request from '.'

it('fetches', async () => {
  fetch.mockResponseOnce(JSON.stringify({ data: '12345' }))
  const response = await request('url.com')
  expect(response.data).toEqual('12345')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('url.com', {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    method: 'GET',
  })
})

it('returns response data keys', async () => {
  fetch.mockResponseOnce(JSON.stringify({ data: { some_attributes: '12345' } }))
  const response = await request('url.com')
  expect(response.data).toEqual({ some_attributes: '12345' })
})

it('should handle native failures', async () => {
  fetch.mockRejectOnce(new Error('Network Error'))

  try {
    await request('https://example.com')
  } catch (e) {
    expect(e.response.status).toBe(-1)
    expect(e.message).toBe('Error')
  }
})

it('has errors and creates xhrHandler', async () => {
  fetch.mockResponseOnce(new Error('fake error message'), { status: 422 })
  try {
    await request('url.com')
  } catch (error) {
    expect(error.message).toEqual('Unprocessable Entity')
    expect(error.response.status).toEqual(422)
    const asyncHandler = await error.asyncHandler
    expect(asyncHandler.response).toEqual(error.response)
    expect(typeof asyncHandler.handle).toBe('function')
  }
})

it('fails when success response is not JSON string', async () => {
  fetch.mockResponseOnce('fake error message', { status: 200 })
  try {
    await request('url.com')
  } catch (error) {
    expect(error.message).toMatch(/invalid json response body/)
  }
})

it('fetches with custom headers', async () => {
  fetch.mockResponseOnce(JSON.stringify({ data: '12345' }))
  const response = await request('url.com', {
    headers: { Accept: 'application/json' },
  })
  expect(response.data).toEqual('12345')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('url.com', {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    method: 'GET',
  })
})

it('posts body', async () => {
  fetch.mockResponseOnce(JSON.stringify({ data: '12345' }, { status: 201 }))
  const response = await request('url.com', {
    method: 'POST',
    body: JSON.stringify({
      account: 'account',
    }),
  })
  expect(response.data).toEqual('12345')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('url.com', {
    body: '{"account":"account"}',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    method: 'POST',
  })
})

it('puts body', async () => {
  fetch.mockResponseOnce(JSON.stringify({ data: '12345' }, { status: 201 }))
  const response = await request('url.com', {
    method: 'PUT',
    body: JSON.stringify({
      account: 'account',
    }),
  })
  expect(response.data).toEqual('12345')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('url.com', {
    body: '{"account":"account"}',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    method: 'PUT',
  })
})

it('throws on 300 statuses', async () => {
  fetch.mockResponseOnce(null, { status: 301 })
  try {
    await request('url.com')
  } catch (error) {
    expect(error.message).toEqual('Moved Permanently')
    const asyncHandler = await error.asyncHandler
    expect(asyncHandler.response).toEqual(error.response)
    expect(typeof asyncHandler.handle).toBe('function')
  }
})

it('throws on 100 statuses', async () => {
  fetch.mockResponseOnce(null, { status: 102 })
  try {
    await request('url.com')
  } catch (error) {
    expect(error.message).toEqual('Processing')
    const asyncHandler = await error.asyncHandler
    expect(asyncHandler.response).toEqual(error.response)
    expect(typeof asyncHandler.handle).toBe('function')
  }
})

describe('request timeout', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  const hang = () =>
    fetch.mockImplementationOnce(
      (url, { signal }) =>
        new Promise((resolve, reject) =>
          signal?.addEventListener('abort', () => reject(new Error('aborted')))
        )
    )

  it('gives up when the server does not answer in time', async () => {
    hang()
    const result = request('https://api.example.com', { timeout: 5000 }).catch(e => e)
    jest.advanceTimersByTime(5000)

    expect(await result).toBeInstanceOf(Error)
  })

  it('leaves no timer behind once the server answered', async () => {
    fetch.mockResponseOnce(JSON.stringify({ ok: true }))

    await expect(request('https://api.example.com', { timeout: 5000 })).resolves.toEqual({
      ok: true,
    })
    expect(jest.getTimerCount()).toBe(0)
  })
})
