import request from '~/request'
import ensureOneSlash from '~/ensureOneSlash'
import makeEvents from './events'
import makePageMeasures from './pageMeasures'

// The analytics endpoint rejects a request with more than 100 events
const maxEventsPerRequest = 100
// Browsers refuse a beacon that does not fit their 64 KiB queue, so no request goes over it
const maxBytesPerRequest = 64 * 1024

const utf8Length = text => {
  let length = 0
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i)
    if (code < 0x80) length += 1
    else if (code < 0x800) length += 2
    else if (code >= 0xd800 && code <= 0xdbff) {
      length += 4
      i++
    } else length += 3
  }
  return length
}

export default sdk => {
  const endpoint = ensureOneSlash(`${sdk.apiUrl}/analytics`)
  let buffer = []
  let timer = null
  let flushInterval = 5_000
  let batchSize = 5
  let holdBatches = false
  const reported = new WeakSet()

  const beaconBody = events => JSON.stringify({ events, pkey: sdk.pkey })
  const fetchBody = events => JSON.stringify({ events })

  // How many events from the start of the list fit one request, at least one
  const countFitting = (events, makeBody) => {
    let bytes = utf8Length(makeBody([]))
    let count = 0
    while (count < events.length) {
      bytes += utf8Length(JSON.stringify(events[count])) + (count > 0 ? 1 : 0)
      if (count > 0 && bytes > maxBytesPerRequest) break
      count++
    }
    return count
  }

  const sendBeacon = events => {
    try {
      return navigator.sendBeacon(endpoint, beaconBody(events)) === true
    } catch (error) {
      console.error(error)
      return false
    }
  }

  const sendRequest = events => {
    try {
      request(ensureOneSlash(endpoint), {
        method: 'POST',
        body: fetchBody(events),
        headers: {
          Accept: 'application/json',
          'X-public-key': sdk.pkey,
        },
      })
    } catch (error) {
      console.error(error)
    }
  }

  const report = events => {
    const fresh = events.filter(event => !reported.has(event))
    fresh.forEach(event => reported.add(event))
    if (fresh.length === 0) return

    try {
      if (typeof sdk.options.onReport === 'function') sdk.options.onReport(fresh)
    } catch (error) {
      console.error(error)
    }
  }

  const flush = (isUnload = false) => {
    if (buffer.length === 0) return

    const events = buffer
    buffer = []
    report(events)

    const useBeacon = !!navigator.sendBeacon && isUnload
    const makeBody = useBeacon ? beaconBody : fetchBody
    const declined = []

    for (let from = 0; from < events.length; ) {
      const rest = events.slice(from, from + maxEventsPerRequest)
      const slice = rest.slice(0, countFitting(rest, makeBody))
      from += slice.length

      if (!useBeacon) sendRequest(slice)
      else if (!sendBeacon(slice)) {
        // A lone event the browser refuses can never go out, so it is dropped rather than retried forever
        if (slice.length === 1 && utf8Length(makeBody(slice)) > maxBytesPerRequest) {
          console.error('xaiku: dropped an event too large to send')
        } else declined.push(...slice)
      }
    }

    buffer = declined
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
