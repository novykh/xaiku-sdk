import isBrowser from '~/isBrowser'

const pageAttributes = {}

export const name = Symbol('XAIKU@memory')

// A page belongs to one visitor, so its stores share what they hold.
// A server answers many visitors from one process, so there every store starts empty.
export default () => {
  const attributes = isBrowser() ? pageAttributes : {}

  const store = {
    name,
    supported: true,
    get: name => attributes[name],
    set: (name, value) => (attributes[name] = value),
    delete: name => delete attributes[name],
  }

  return store
}
