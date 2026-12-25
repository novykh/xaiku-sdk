import getCookieDomain from '~/cookieDomain'
import isBrowser from '~/isBrowser'
import { deserialize, serialize } from '~/json'
import validateStore from './validateStore'

const defaultConfig = {
  crossSubdomain: true,
  secure: true,
  expiresAfterDays: 7,
}

const getExpiresUtcString = days => {
  const date = new Date()
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
  return date.toUTCString()
}

export const name = Symbol('XAIKU@cookie')

export default sdk => {
  const { crossSubdomain, secure, expiresAfterDays } = sdk.options?.store || defaultConfig

  const store = {
    name,
    supported: isBrowser(),
    get: name => {
      try {
        const prefix = `${encodeURIComponent(name)}=`
        const cookie = document.cookie
          .split(';')
          .map(part => part.trim())
          .find(part => part.startsWith(prefix))

        return cookie ? deserialize(decodeURIComponent(cookie.slice(prefix.length))) : null
        // eslint-disable-next-line no-unused-vars
      } catch (e) {
        // do nothing
      }
      return null
    },
    set: (name, value) => {
      const domain = crossSubdomain && getCookieDomain()
      let cookieString = `${encodeURIComponent(name)}=${encodeURIComponent(serialize(value))}; path=/`

      if (expiresAfterDays) cookieString += `; expires=${getExpiresUtcString(expiresAfterDays)}`
      if (domain) cookieString += `; domain=.${domain}`
      if (secure) cookieString += '; secure'

      document.cookie = cookieString
    },
    delete: name => store.set(name, ''),
  }

  validateStore(store)

  return store
}
