import makeCookieStore from './cookie'

describe('cookie store on a page with other cookies', () => {
  it('works next to a cookie it cannot decode', () => {
    document.cookie = 'other=%E0%A4%A; path=/'
    const store = makeCookieStore({ options: {} })
    store.set('id', 'abc')

    expect(store.supported).toBe(true)
    expect(store.get('id')).toBe('abc')
  })

  it('reads back a value that holds a semicolon', () => {
    const store = makeCookieStore({ options: {} })
    store.set('copy', { text: 'Buy now; save 20%' })

    expect(store.get('copy')).toEqual({ text: 'Buy now; save 20%' })
  })
})
