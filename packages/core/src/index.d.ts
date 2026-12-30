import { Options, SdkBaseInstance } from '@xaiku/shared/types'

export const defaultOptions: Options

declare function makeXaikuSdk(options?: Options): SdkBaseInstance

export default makeXaikuSdk
