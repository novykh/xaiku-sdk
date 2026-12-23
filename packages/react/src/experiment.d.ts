import { Context, FunctionComponent, ReactNode } from 'react'

export const ExperimentContext: Context<string | null>

export const useExperimentId: () => string | null

export interface ExperimentProviderProps {
  id?: string
  children?: ReactNode
}

declare const ExperimentProvider: FunctionComponent<ExperimentProviderProps>

export default ExperimentProvider
