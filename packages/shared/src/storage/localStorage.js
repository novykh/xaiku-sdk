import makeWebStore from './makeWebStore'

export const name = Symbol('XAIKU@localStorage')

export default () => makeWebStore(name, 'localStorage')
