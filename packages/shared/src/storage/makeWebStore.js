import isBrowser from '~/isBrowser'
import { deserialize, serialize } from '~/json'
import validateStore from './validateStore'

// Reading window.localStorage throws when the browser blocks site data, and writing throws when
// the storage is full. Neither may reach the host page.
const attempt = (callback, fallback = null) => {
  try {
    return callback()
  } catch {
    return fallback
  }
}

export default (name, storageName) => {
  const store = {
    name,
    supported: isBrowser() && attempt(() => !!window[storageName], false),
    get: key => attempt(() => deserialize(window[storageName].getItem(key))),
    set: (key, value) => attempt(() => window[storageName].setItem(key, serialize(value))),
    delete: key => attempt(() => window[storageName].removeItem(key)),
  }

  validateStore(store)

  return store
}
