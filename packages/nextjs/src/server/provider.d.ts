import { ReactElement, ReactNode } from 'react'
import { SdkInstance } from "@xaiku/react"

export interface ProviderProps {
  children: ReactNode;
  pkey?: string;
  userId?: string;
  sdk?: SdkInstance;
  [key: string]: any;
}

declare const Provider: (props: ProviderProps) => Promise<ReactElement>

export default Provider
