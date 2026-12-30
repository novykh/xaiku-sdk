import { Options, SdkNodeInstance } from '@xaiku/shared/types'

export type { Options, SdkNodeInstance }

declare function makeXaikuSdk(options?: Options): Promise<SdkNodeInstance>

export default makeXaikuSdk
