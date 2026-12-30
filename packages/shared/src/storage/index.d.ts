import { Store, StoreOptions } from '~/types'

interface StoreOwner {
  options?: { store?: StoreOptions; [key: string]: any }
}

export type StoreNames = 'cookie' | 'localStorage' | 'sessionStorage' | 'memory'

export const storeNames: Record<StoreNames, string>

export const stores: Record<StoreNames, (sdk: StoreOwner) => Store>

declare function makeStore(sdk: StoreOwner): Store

export default makeStore
