import request from '~/request'
import ensureOneSlash from '~/ensureOneSlash'
import makeEvents from './events'
import makePageMeasures from './pageMeasures'

// The analytics endpoint rejects a request with more than 100 events
const maxEventsPerRequest = 100

export default sdk => {
  const endpoint = ensureOneSlash(`${sdk.apiUrl}/analytics`)
  let buffer = []
  let timer = null
  let flushInterval = 5_000
  let batchSize = 5
  let holdBatches = false

  const send = (events, isUnload) => {
    if (navigator.sendBeacon && isUnload) {
      navigator.sendBeacon(endpoint, JSON.stringify({ events, pkey: sdk.pkey }))
    } else {
      request(ensureOneSlash(endpoint), {
        method: 'POST',
        body: JSON.stringify({ events }),
        headers: {
          Accept: 'application/json',
          'X-public-key': sdk.pkey,
        },
      })
    }
  }

  const flush = (isUnload = false) => {
    if (buffer.length === 0) return

    const events = buffer
    buffer = []

    try {
      if (typeof sdk.options.onReport === 'function') sdk.options.onReport(events)
    } catch (error) {
      console.error(error)
    }

    for (let from = 0; from < events.length; from += maxEventsPerRequest) {
      try {
        send(events.slice(from, from + maxEventsPerRequest), isUnload)
      } catch (error) {
        console.error(error)
      }
    }
  }

  const addMetric = metric => {
    buffer.push(metric)

    if (buffer.length >= batchSize && !holdBatches) flush()
  }

  const startTimer = () => {
    if (timer) return

    timer = setInterval(() => flush(), flushInterval)
  }

  const stopTimer = () => {
    if (!timer) return

    clearInterval(timer)
    timer = null
  }

  const unloadFlush = () => flush(true)
  window.addEventListener('unload', unloadFlush)

  startTimer()

  const offMetricReport = sdk.on('metric:report', (eventName, metric = {}) => {
    const urlParams = new URLSearchParams(window.location.search)
    const clientAttributes = sdk.client ? sdk.client.getAttributes() : {}

    const baseMetric = {
      ...clientAttributes,
      pathname: window.location.pathname,
      referrer: document.referrer,
      ...(!!sdk.options.searchParams &&
        sdk.options.searchParams.reduce((h, k) => {
          h[k] = urlParams.get(k) || ''
          return h
        }, {})),
    }

    addMetric({ ...baseMetric, ...metric, eventName, ...(sdk.options?.testMode && { test: true }) })
  })

  const flushOnHide = addMetrics => {
    holdBatches = true
    try {
      addMetrics()
    } finally {
      holdBatches = false
    }
    flush(true)
  }

  const pageMeasures = makePageMeasures(sdk, { flushOnHide })

  const destroy = () => {
    flush()
    pageMeasures.destroy()

    window.removeEventListener('unload', unloadFlush)

    offMetricReport()
    stopTimer()

    buffer = null
  }

  return {
    addMetric,
    flush,
    destroy,
    events: makeEvents(sdk, { onExperimentView: pageMeasures.start }),
  }
}
