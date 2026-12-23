import { FunctionComponent, ReactNode } from 'react'

export const useText: <Fallback = undefined>(
  experimentId: string | null | undefined,
  id: string,
  fallback?: Fallback,
  control?: boolean
) => string | Fallback

export interface TextProps {
  id: string
  experimentId?: string | null
  children?: ReactNode | ((text: string) => ReactNode)
  fallback?: ReactNode
  control?: boolean
}

export const Text: FunctionComponent<TextProps>
