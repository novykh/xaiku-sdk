import request from '~/request'
import ensureOneSlash from '~/ensureOneSlash'
import makeEvents from './events'
import makeIntegrations from './integrations'
import makePageMeasures from './pageMeasures'

// The analytics endpoint rejects a request with more than 100 events or more than 1 MiB
const maxEventsPerRequest = 100
const maxRequestBytes = 1024 * 1024
// Browsers refuse a beacon that does not fit their 64 KiB queue
const maxBeaconBytes = 64 * 1024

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

const eventsStart = '{"events":['

// A value JSON cannot write (a BigInt, a cycle) costs that one event, never the ones around it
const serialize = event => {
  try {
    const json = JSON.stringify(event)
    if (typeof json === 'string') return [{ json, bytes: utf8Length(json) }]
    console.error('xaiku: dropped an event that is not JSON')
  } catch (error) {
    console.error(error)
  }
  return []
}

export default sdk => {
  const endpoint = ensureOneSlash(`${sdk.apiUrl}/analytics`)
  let buffer = []
  // Events a beacon did not take, already shown to onReport, waiting for the next flush
  let declined = []
  let flushing = false
  let timer = null
  let flushInterval = 5_000
  let batchSize = 5
  let holdBatches = false
  let destroyed = false

  const sendBeacon = body => {
    try {
      return navigator.sendBeacon(endpoint, body) === true
    } catch (error) {
      console.error(error)
      return false
    }
  }

  const sendRequest = body => {
    try {
      // A blocked or failed request must not become an unhandled rejection on the site
      request(ensureOneSlash(endpoint), {
        method: 'POST',
        body,
        headers: {
          Accept: 'application/json',
          'X-public-key': sdk.pkey,
        },
      }).catch(() => {})
    } catch (error) {
      console.error(error)
    }
  }

  // onReport gets the array that is about to be sent, so what it removes, adds or changes is kept
  const report = events => {
    if (events.length === 0 || typeof sdk.options.onReport !== 'function') return
    try {
      sdk.options.onReport(events)
    } catch (error) {
      console.error(error)
    }
  }

  // Batches of serialized events: at most 100 each and within maxBytes, but never empty
  const batchesOf = (items, wrapperBytes, maxBytes) =>
    items.reduce((batches, item) => {
      const last = batches[batches.length - 1]
      const fits =
        last && last.items.length < maxEventsPerRequest && last.bytes + 1 + item.bytes <= maxBytes
      if (fits) {
        last.items.push(item)
        last.bytes += 1 + item.bytes
      } else batches.push({ items: [item], bytes: wrapperBytes + item.bytes })
      return batches
    }, [])

  const flush = (isUnload = false) => {
    if (flushing || destroyed) return
    if (buffer.length === 0 && declined.length === 0) return
    flushing = true

    try {
      const events = buffer
      buffer = []
      report(events)
      // Events tracked inside onReport go out with this flush, without another onReport call
      const tracked = buffer
      buffer = []
      const items = [...declined, ...[...events, ...tracked].flatMap(serialize)]
      declined = []

      const useBeacon = !!navigator.sendBeacon && isUnload
      const end = useBeacon
        ? JSON.stringify({ events: [], pkey: sdk.pkey }).slice(eventsStart.length)
        : ']}'
      const wrapperBytes = utf8Length(eventsStart) + utf8Length(end)
      const maxBytes = useBeacon ? maxBeaconBytes : maxRequestBytes

      batchesOf(items, wrapperBytes, maxBytes).forEach(batch => {
        const body = eventsStart + batch.items.map(({ json }) => json).join(',') + end
        if (useBeacon) {
          if (!sendBeacon(body)) declined.push(...batch.items)
        } else if (batch.bytes > maxRequestBytes) {
          console.error('xaiku: dropped an event too large for the server to accept')
        } else sendRequest(body)
      })
    } catch (error) {
      console.error(error)
    } finally {
      flushing = false
    }
  }

  const addMetric = metric => {
    if (destroyed) return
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

  // pagehide, not unload: an unload listener keeps the page out of the back/forward cache
  const leaveFlush = () => {
    reportWaiting()
    pageMeasures.report()
    flush(true)
  }
  window.addEventListener('pagehide', leaveFlush)

  startTimer()

  const toMetric = (eventName, metric = {}) => {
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

    return { ...baseMetric, ...metric, eventName, ...(sdk.options?.testMode && { test: true }) }
  }

  const reportToIntegrations = makeIntegrations(sdk)

  const offMetricReport = sdk.on('metric:report', (eventName, metric) => {
    try {
      addMetric(toMetric(eventName, metric))
    } catch (error) {
      console.error(error)
    }
    try {
      reportToIntegrations(eventName, metric)
    } catch (error) {
      console.error(error)
    }
  })

  const flushOnHide = addMetrics => {
    holdBatches = true
    try {
      addMetrics()
    } catch (error) {
      console.error(error)
    } finally {
      holdBatches = false
    }
    flush(true)
  }

  const pageMeasures = makePageMeasures(sdk, { flushOnHide })
  const { events, reportWaiting } = makeEvents(sdk, { onExperimentView: pageMeasures.start })
  // The experiments module listens first, so the variants are selected by now
  const offFetched = sdk.on('experiments:fetched', reportWaiting)

  const destroy = () => {
    if (destroyed) return
    try {
      reportWaiting()
      pageMeasures.destroy()
      flush()
    } catch (error) {
      console.error(error)
    } finally {
      window.removeEventListener('pagehide', leaveFlush)
      offMetricReport()
      offFetched()
      stopTimer()
      destroyed = true
    }
  }

  return {
    addMetric,
    flush,
    destroy,
    events,
  }
}
