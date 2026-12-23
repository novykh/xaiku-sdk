import { SdkInstance, Options } from '@xaiku/browser'

export type { SdkInstance, Options }

export { default as XaikuProvider, XaikuContext, ProviderProps } from './provider'
export {
  default as Experiment,
  ExperimentContext,
  useExperimentId,
  ExperimentProviderProps,
} from './experiment'
export { Text, useText, TextProps } from './text'
export * from './useTrack'

declare function makeXaikuSdk(options?: Options): SdkInstance

export default makeXaikuSdk
