const toSeconds = milliseconds => milliseconds / 1000

export const readScroll = () => {
  if (!document.body) return null
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
  const scrollable = docHeight - window.innerHeight
  if (scrollable <= 0) return null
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
  const cancels = new Set()
  let listening = false
  let destroyed = false

  const sampleScroll = measure => {
    const percent = readScroll()
    if (percent === null) return
    measure.maxScroll = Math.max(measure.maxScroll ?? 0, percent)
  }

  const onScroll = () => {
    started.forEach(measure => {
      if (!measure.reported) sampleScroll(measure)
    })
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
        sdk.trigger('metric:report', 'scroll_depth', {
          ...ids,
          scrollDepth: measure.maxScroll ?? 100,
        })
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

  const readOnNextTask = (experimentId, variantId) => {
    const timer = setTimeout(() => {
      cancels.delete(cancel)
      reportLoadTime(experimentId, variantId)
    }, 0)
    const cancel = () => clearTimeout(timer)
    cancels.add(cancel)
  }

  const start = (experimentId, variantId) => {
    if (destroyed || sdk.options.skipPageMeasures) return
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (started.has(experimentId)) return

    const measure = { variantId, startTime: Date.now(), reported: false }
    started.set(experimentId, measure)
    listen()
    sampleScroll(measure)

    if (reportLoadTime(experimentId, variantId)) return

    // loadEventEnd is still 0 while the load event is dispatched, and a load listener added now is not called
    if (document.readyState === 'complete') return readOnNextTask(experimentId, variantId)

    const onLoad = () => {
      cancels.delete(cancel)
      window.removeEventListener('load', onLoad)
      readOnNextTask(experimentId, variantId)
    }
    const cancel = () => window.removeEventListener('load', onLoad)
    cancels.add(cancel)
    window.addEventListener('load', onLoad)
  }

  // A page that stays open after the SDK is shut down would otherwise never report
  const destroy = () => {
    if (destroyed) return
    report()
    destroyed = true
    cancels.forEach(cancel => cancel())
    cancels.clear()
    if (!listening) return
    listening = false
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pagehide', report)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  }

  return { start, destroy }
}
