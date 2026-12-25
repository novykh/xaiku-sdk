import makeWebStore from './makeWebStore'

export const name = Symbol('XAIKU@sessionStorage')

export default () => makeWebStore(name, 'sessionStorage')
