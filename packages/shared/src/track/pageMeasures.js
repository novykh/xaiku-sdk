const toSeconds = milliseconds => milliseconds / 1000

export const readScrollPercent = () => {
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
  const scrollable = docHeight - window.innerHeight
  if (scrollable <= 0) return 100
  return Math.min((scrollTop / scrollable) * 100, 100)
}

export const readLoadSeconds = () => {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) return null
  const [navigation] = performance.getEntriesByType('navigation')
  return navigation?.loadEventEnd > 0 ? toSeconds(navigation.loadEventEnd) : null
}

export const secondsSince = startTime => toSeconds(Date.now() - startTime)

export default (sdk, { flushOnHide }) => {
  const started = new Map()
  let maxScroll = 0
  let listening = false

  const onScroll = () => {
    maxScroll = Math.max(maxScroll, readScrollPercent())
  }

  const report = () => {
    const pending = [...started].filter(([, measure]) => !measure.reported)
    if (pending.length === 0) return
    onScroll()

    flushOnHide(() => {
      pending.forEach(([experimentId, measure]) => {
        measure.reported = true
        const ids = { experimentId, variantId: measure.variantId }
        sdk.trigger('metric:report', 'dwell_time', {
          ...ids,
          timeOnPage: secondsSince(measure.startTime),
        })
        sdk.trigger('metric:report', 'scroll_depth', { ...ids, scrollDepth: maxScroll })
      })
    })
  }

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') report()
  }

  const listen = () => {
    if (listening) return
    listening = true
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pagehide', report)
    document.addEventListener('visibilitychange', onVisibilityChange)
  }

  const reportLoadTime = (experimentId, variantId) => {
    const loadTime = readLoadSeconds()
    if (loadTime === null) return false
    sdk.trigger('metric:report', 'performance', { experimentId, variantId, loadTime })
    return true
  }

  const start = (experimentId, variantId) => {
    if (sdk.options.skipPageMeasures) return
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (started.has(experimentId)) return

    started.set(experimentId, { variantId, startTime: Date.now(), reported: false })
    listen()
    onScroll()

    if (reportLoadTime(experimentId, variantId)) return

    const onLoad = () => {
      window.removeEventListener('load', onLoad)
      setTimeout(() => reportLoadTime(experimentId, variantId), 0)
    }
    window.addEventListener('load', onLoad)
  }

  const destroy = () => {
    if (!listening) return
    listening = false
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pagehide', report)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }

  return { start, destroy }
}
