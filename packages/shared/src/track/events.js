import { now, readScroll, readLoadSeconds, secondsSince } from './pageMeasures'

export default (sdk, { onExperimentView } = {}) => {
  const withVariant = ({ variantId, ...extraData }) => {
    const selected = variantId ?? sdk.getVariantId(extraData.experimentId)
    return selected ? { ...extraData, variantId: selected } : extraData
  }

  let waiting = []

  // Before the variants have loaded there is nobody to credit yet
  const reportWithVariant = (eventName, extraData) => {
    const metric = withVariant(extraData)
    if (metric.variantId || !sdk.isFetchingExperiments()) {
      sdk.trigger('metric:report', eventName, metric)
    } else waiting.push([eventName, extraData])
  }

  const reportWaiting = () => {
    const events = waiting
    waiting = []
    events.forEach(([eventName, extraData]) =>
      sdk.trigger('metric:report', eventName, withVariant(extraData))
    )
  }

  // 1. Impression: Track when a variant is shown.
  const trackView = ({ variantId, ...extraData } = {}) => {
    const selected = variantId ?? sdk.getSelectedVariantId(extraData.experimentId)
    if (!selected) return false
    const metric = { ...extraData, variantId: selected }
    sdk.trigger('metric:report', 'impression', metric)
    if (!extraData.partId) onExperimentView?.(extraData.experimentId, selected)
    return true
  }

  // 2. Click: Track when a variant is clicked.
  const trackClick = (extraData = {}) => {
    reportWithVariant('click', extraData)
  }

  // 3. Dwell/Reading Time: Start/stop timer for how long a variant is in view (seconds).
  // Returns start/stop functions so you can control when timing begins and ends.
  const trackDwellTime = (extraData = {}) => {
    let startTime = null
    return {
      start: () => {
        startTime = now()
      },
      stop: () => {
        if (startTime !== null) {
          sdk.trigger('metric:report', 'dwell_time', {
            ...extraData,
            timeOnPage: secondsSince(startTime),
          })
          startTime = null
        }
      },
    }
  }

  // 4. Scroll Depth: Track how far the user scrolls down the page.
  // This function listens to scroll events and flushes a "scroll_depth" event on beforeunload.
  const trackScrollDepth = (extraData = {}) => {
    let maxScroll = null
    const onScroll = () => {
      const percent = readScroll()
      if (percent !== null) maxScroll = Math.max(maxScroll ?? 0, percent)
    }

    onScroll()
    window.addEventListener('scroll', onScroll)

    window.addEventListener('beforeunload', () => {
      onScroll()
      sdk.trigger('metric:report', 'scroll_depth', { ...extraData, scrollDepth: maxScroll ?? 100 })
    })
  }

  /* ---------------------------------------------------------------------------
   Conversion & Behavioral Metrics
--------------------------------------------------------------------------- */

  // 5. Conversion: Capture actions such as form submissions or sign-ups.
  const trackConversion = (extraData = {}) => {
    reportWithVariant('conversion', extraData)
  }

  // 6. Time-to-Conversion: Record the time interval from an initial impression to conversion.
  const trackTimeToConversion = (impressionTimestamp, extraData = {}) => {
    const timeDiff = Date.now() - new Date(impressionTimestamp).getTime()
    sdk.trigger('metric:report', 'time_to_conversion', { ...extraData, timeToConversion: timeDiff })
  }

  // 7. Bounce Rate: Detect if users leave quickly after viewing a variant.
  const trackBounce = (extraData = {}) => {
    const threshold = 5 // seconds
    const startTime = now()
    window.addEventListener('beforeunload', () => {
      const dwell = secondsSince(startTime)
      if (dwell < threshold) {
        sdk.trigger('metric:report', 'bounce', { ...extraData, timeOnPage: dwell })
      }
    })
  }

  /* ---------------------------------------------------------------------------
   Interaction Quality Signals
--------------------------------------------------------------------------- */

  // 8. Hover/Mouse Tracking: Capture hover duration over a specific element.
  const trackHover = (element, extraData = {}) => {
    let hoverStart = null
    element.addEventListener('mouseenter', () => {
      hoverStart = Date.now()
    })
    element.addEventListener('mouseleave', () => {
      if (hoverStart) {
        const hoverDuration = Date.now() - hoverStart
        sdk.trigger('metric:report', 'hover', { ...extraData, hoverDuration })
        hoverStart = null
      }
    })
  }

  // 9. Feedback/Sentiment: Capture user feedback such as a rating.
  const trackFeedback = (rating, extraData = {}) => {
    sdk.trigger('metric:report', 'feedback', { ...extraData, rating })
  }

  /* ---------------------------------------------------------------------------
   Performance & Error Metrics
--------------------------------------------------------------------------- */

  // 10. Performance Metrics: Capture load times and interaction delays.
  const trackPerformanceMetrics = (extraData = {}) => {
    const loadTime = readLoadSeconds()
    if (loadTime !== null) {
      sdk.trigger('metric:report', 'performance', { ...extraData, loadTime })
    }
  }

  // 11. Error Tracking: Capture JavaScript errors as events.
  const trackError = (error, extraData = {}) => {
    sdk.trigger('metric:report', 'error', {
      ...extraData,
      errorMessage: error.message,
      stack: error.stack,
    })
  }

  /* ---------------------------------------------------------------------------
   Advanced Distribution Metrics
--------------------------------------------------------------------------- */

  // 12. Numeric Metric Capture: Record raw numeric values (e.g., loadTime, interactionDelay)
  // This data can later be aggregated into histograms or statistical distributions on the backend.
  const trackNumericMetric = (metricName, value, extraData = {}) => {
    sdk.trigger('metric:report', metricName, { ...extraData, value })
  }

  // Export all functions for integration in your A/B testing SDK.
  const events = {
    trackView,
    trackClick,
    trackDwellTime,
    trackScrollDepth,
    trackConversion,
    trackTimeToConversion,
    trackBounce,
    trackHover,
    trackFeedback,
    trackPerformanceMetrics,
    trackError,
    trackNumericMetric,
  }

  return { events, reportWaiting }
}
