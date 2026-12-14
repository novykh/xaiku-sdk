const toSeconds = milliseconds => milliseconds / 1000

// Not the wall clock: a device that corrects its time must not change a time on page
export const now = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

export const readScroll = () => {
  if (!document.body) return null
  const scrollTop = window.pageYOffset || document.documentElement.scrollTop
  const docHeight = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
  const scrollable = docHeight - window.innerHeight
  if (scrollable <= 0) return null
  return Math.min((scrollTop / scrollable) * 100, 100)
}

const readNavigation = () => {
  if (typeof performance === 'undefined' || !performance.getEntriesByType) return null
  return performance.getEntriesByType('navigation')[0] ?? null
}

export const readLoadSeconds = () => {
  const navigation = readNavigation()
  return navigation?.loadEventEnd > 0 ? toSeconds(navigation.loadEventEnd) : null
}

export const secondsSince = startTime => Math.max(0, toSeconds(now() - startTime))

// After an in-app navigation the load time belongs to the page the visitor arrived on
const isOnLoadedPage = () => {
  const loadedUrl = readNavigation()?.name
  if (!loadedUrl) return true
  try {
    return new URL(loadedUrl).pathname === window.location.pathname
  } catch {
    return true
  }
}

// Runs in the site's page, from its events and timers: an error here must stay here
const guarded =
  run =>
  (...args) => {
    try {
      return run(...args)
    } catch (error) {
      console.error(error)
    }
  }

export default (sdk, { flushOnHide }) => {
  const started = new Map()
  const cancels = new Set()
  let listening = false
  let destroyed = false

  const send = guarded((eventName, metric) => sdk.trigger('metric:report', eventName, metric))

  const sampleScroll = measures => {
    if (measures.length === 0) return
    const percent = readScroll()
    if (percent === null) return
    measures.forEach(measure => {
      measure.maxScroll = Math.max(measure.maxScroll ?? 0, percent)
    })
  }

  const onScroll = guarded(() =>
    sampleScroll([...started.values()].filter(measure => !measure.reported))
  )

  const report = guarded(() => {
    const seen = [...started].filter(
      ([, measure]) => !measure.reported && measure.startTime !== null
    )
    if (seen.length === 0) return
    sampleScroll(seen.map(([, measure]) => measure))

    flushOnHide(() => {
      seen.forEach(([experimentId, measure]) => {
        measure.reported = true
        const seenOn = { experimentId, variantId: measure.variantId, pathname: measure.pathname }
        send('dwell_time', { ...seenOn, timeOnPage: secondsSince(measure.startTime) })
        send('scroll_depth', { ...seenOn, scrollDepth: measure.maxScroll ?? 100 })
      })
    })
  })

  const isHidden = () => document.visibilityState === 'hidden'

  const onVisibilityChange = guarded(() => {
    if (isHidden()) return report()
    started.forEach(measure => {
      if (measure.startTime === null) measure.startTime = now()
    })
  })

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
    send('performance', { experimentId, variantId, loadTime })
    return true
  }

  const readOnNextTask = (experimentId, variantId) => {
    const timer = setTimeout(
      guarded(() => {
        cancels.delete(cancel)
        reportLoadTime(experimentId, variantId)
      }),
      0
    )
    const cancel = () => clearTimeout(timer)
    cancels.add(cancel)
  }

  const start = guarded((experimentId, variantId) => {
    if (destroyed || sdk.options.skipPageMeasures) return
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    if (started.has(experimentId)) return

    // The time a page spends in a background tab, before the visitor sees it, is not time on page
    const measure = {
      variantId,
      pathname: window.location.pathname,
      startTime: isHidden() ? null : now(),
      reported: false,
    }
    started.set(experimentId, measure)
    listen()
    sampleScroll([measure])

    if (!isOnLoadedPage()) return
    if (reportLoadTime(experimentId, variantId)) return

    // loadEventEnd is still 0 while the load event is dispatched, and a load listener added now is not called
    if (document.readyState === 'complete') return readOnNextTask(experimentId, variantId)

    const onLoad = guarded(() => {
      cancels.delete(cancel)
      window.removeEventListener('load', onLoad)
      readOnNextTask(experimentId, variantId)
    })
    const cancel = () => window.removeEventListener('load', onLoad)
    cancels.add(cancel)
    window.addEventListener('load', onLoad)
  })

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

  return { start, report, destroy }
}
