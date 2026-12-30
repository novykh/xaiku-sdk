import { Store } from './store'

export interface StoreOptions {
  name?: string
  custom?: any | null
  /** Cookie store only */
  crossSubdomain?: boolean
  /** Cookie store only */
  secure?: boolean
  /** Cookie store only */
  expiresAfterDays?: number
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
  onReport?: ((events: any[]) => void) | null
  [key: string]: any
}

export interface PerformanceObserverInstance {
  connect: (entryType?: string) => void
  disconnect: (entryType?: string) => void
  get: (entryType: string) => any
  all: Record<string, any>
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

export interface SdkClient {
  getAttribute: (key: string) => any
  getAttributes: () => Record<string, any>
  setAttribute: (key: string, value: any) => any
  setAttributes: (values: Record<string, any>) => void
  destroy?: () => void
}

export interface FnProxy {
  canProxyFn: (fn: any) => boolean
  proxy: (
    obj: any,
    fnNames: string | string[],
    callback?: (...args: any[]) => void,
    context?: string
  ) => any
  proxyFn: (
    fnName: string,
    fn: any,
    callback?: (...args: any[]) => void,
    context?: string,
    obj?: any
  ) => any
  unproxy: () => void
  xaikuFnSymbol: symbol
  proxyStates: { start: string; end: string; error: string }
}

export interface SdkExperiments {
  getExperiments: (
    ids?: string | string[],
    options?: { force?: boolean }
  ) => Promise<Record<string, any>>
  setExperiments: (experiments: Record<string, any>) => void
  selectVariants: (
    experiments: Record<string, any>,
    options?: { force?: boolean }
  ) => Record<string, any> | null
  getVariants: () => Record<string, any> | null
  setVariants: (variants: Record<string, any>) => void
  getVariant: (experimentId: string, options?: { control?: boolean }) => any
  getVariantId: (experimentId: string) => string | null
  getSelectedVariantId: (experimentId: string) => string | null
  getSeenVariant: (experimentId: string) => { id: string; label?: string } | null
  isFetchingExperiments: () => boolean
  hasFetchedExperiments: () => boolean
  getVariantText: (
    experimentId: string,
    partId: string,
    options?: { control?: boolean }
  ) => string | null
}

export interface SdkBaseInstance extends FnProxy {
  options: Options
  appName: string
  version: string
  guid: string
  pkey?: string
  apiUrl: string
  token: string
  experimentIds: string[]
  storage: Store
  client?: SdkClient
  trigger: (event: string, ...args: any[]) => void
  on: (event: string, callback: (...args: any[]) => void) => Unsubscribe
  once: (event: string, callback: (...args: any[]) => void) => () => void
  off: (event: string, callback: (...args: any[]) => void) => void
  offAll: () => void
  destroy: () => void
}

export interface SdkInstance extends SdkBaseInstance, SdkExperiments {
  pos: PerformanceObserverInstance
  track: {
    events: TrackEvents
    addMetric: (metric: Record<string, any>) => void
    flush: (isUnload?: boolean) => void
    destroy: () => void
  }
}

export interface SdkNodeInstance extends SdkBaseInstance, SdkExperiments {}
