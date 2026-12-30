import { ReactElement, ReactNode } from 'react'
import { SdkInstance, SdkNodeInstance } from '@xaiku/shared/types'

export interface ProviderProps {
  children: ReactNode;
  pkey?: string;
  userId?: string | number;
  sdk?: SdkInstance | SdkNodeInstance;
  [key: string]: any;
}

declare const Provider: (props: ProviderProps) => Promise<ReactElement>

export default Provider
