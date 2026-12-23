export interface TrackViewOptions {
  experimentId: string | null | undefined
  variantId?: string | null
  partId?: string
}

export type TrackClickOptions = TrackViewOptions

export interface TrackConversionOptions extends TrackViewOptions {
  value?: number
}

export const useTrackView: (options: TrackViewOptions) => void

export const useTrackClick: (options: TrackClickOptions) => () => void

export const useTrackConversion: (options: TrackConversionOptions) => () => void
