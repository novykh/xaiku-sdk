import { SdkInstance, Options } from "@xaiku/shared/types"

export * from "@xaiku/shared/types"

declare function makeXaikuSdk(options?: Options): SdkInstance

export default makeXaikuSdk
