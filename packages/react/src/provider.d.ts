import { Context, FunctionComponent, ReactNode } from 'react'
import { SdkInstance, Options } from '@xaiku/browser'

export const XaikuContext: Context<SdkInstance | null>

export const useSdk: () => SdkInstance | null

export interface ProviderProps extends Options {
  children?: ReactNode
  pkey?: string
  sdk?: SdkInstance
}

declare const XaikuProvider: FunctionComponent<ProviderProps>

export default XaikuProvider
