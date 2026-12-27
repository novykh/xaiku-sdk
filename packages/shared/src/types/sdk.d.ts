
export interface StoreOptions {
  name: string
  custom: any | null
}

export interface PostHogClient {
  register: (properties: Record<string, any>) => void
  capture: (name: any, properties?: any) => any
  is_capturing?: () => boolean
  has_opted_out_capturing?: () => boolean
  get_explicit_consent_status?: () => string
}

export interface Integrations {
  /** `true` uses `window.posthog`. The Next.js provider accepts only `true`. */
  posthog?: boolean | PostHogClient
  /** Uses `window.gtag`, which Google's tag creates. */
  ga4?: boolean
}

export interface Options {
  framework?: string
  store?: StoreOptions
  skipClient?: boolean
  integrations?: Integrations
  [key: string]: any
}

export interface PerformanceObserverInstance {
  connect: () => void
  disconnect: () => void
}

export interface Unsubscribe {
  (): void
  on: (event: string, callback: (...args: any[]) => void) => Unsubscribe
}

export interface TrackData {
  experimentId?: string
  variantId?: string
  partId?: string
  [key: string]: any
}

export interface TrackEvents {
  trackView: (data?: TrackData) => boolean
  trackClick: (data?: TrackData) => void
  trackConversion: (data?: TrackData) => void
  trackDwellTime: (data?: TrackData) => { start: () => void; stop: () => void }
  trackScrollDepth: (data?: TrackData) => void
  trackTimeToConversion: (impressionTimestamp: string | number | Date, data?: TrackData) => void
  trackBounce: (data?: TrackData) => void
  trackHover: (element: any, data?: TrackData) => void
  trackFeedback: (rating: any, data?: TrackData) => void
  trackPerformanceMetrics: (data?: TrackData) => void
  trackError: (error: { message: string; stack?: string }, data?: TrackData) => void
  trackNumericMetric: (name: string, value: number, data?: TrackData) => void
}

interface SdkBaseInstance {
  options: Options
  trigger: (event: string, ...args: any[]) => void
  client?: {
    destroy?: () => void
  }
  on: (event: string, callback: (...args: any[]) => void) => Unsubscribe
  destroy: () => void
}

export interface SdkInstance extends SdkBaseInstance {
  pos: PerformanceObserverInstance
  guid: string
  pkey?: string
  once: (event: string, callback: (...args: any[]) => void) => () => void
  off: (event: string, callback: (...args: any[]) => void) => void
  getExperiments: (
    ids?: string | string[],
    options?: { force?: boolean }
  ) => Promise<Record<string, any>>
  selectVariants: (
    experiments: Record<string, any>,
    options?: { force?: boolean }
  ) => Record<string, any> | null
  getVariants: () => Record<string, any> | null
  getVariant: (experimentId: string, options?: { control?: boolean }) => any
  getVariantId: (experimentId: string) => string | null
  getSelectedVariantId: (experimentId: string) => string | null
  getSeenVariant: (experimentId: string) => { id: string; label?: string } | null
  isFetchingExperiments: () => boolean
  getVariantText: (
    experimentId: string,
    partId: string,
    options?: { control?: boolean }
  ) => string | null
  track: {
    events: TrackEvents
    addMetric: (metric: Record<string, any>) => void
    flush: (isUnload?: boolean) => void
    destroy: () => void
  }
}

export type SdkNodeInstance = SdkBaseInstance
