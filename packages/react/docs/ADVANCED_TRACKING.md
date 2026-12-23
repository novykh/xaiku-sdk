# Advanced tracking

`@xaiku/react` has hooks for views, clicks and conversions only (see [Tracking](./TRACKING.md)). The other events are methods on `sdk.track.events`. Get the SDK from `XaikuContext`.

```jsx
import { useContext } from 'react'
import { XaikuContext } from '@xaiku/react'

const Rating = ({ experimentId }) => {
  const sdk = useContext(XaikuContext)

  const rate = rating =>
    sdk?.track.events.trackFeedback(rating, {
      experimentId,
      variantId: sdk.getVariantId(experimentId),
    })

  return <button onClick={() => rate(5)}>Great</button>
}
```

The SDK is `null` until the provider has mounted.

`trackView`, `trackClick` and `trackConversion` fill in `variantId` when you leave it out. The other methods do not, so pass it yourself.

## Dwell time and hover

```jsx
import { useContext, useEffect, useRef } from 'react'
import { XaikuContext } from '@xaiku/react'

const Card = ({ experimentId }) => {
  const sdk = useContext(XaikuContext)
  const ref = useRef(null)

  useEffect(() => {
    if (!sdk) return

    const extra = { experimentId, variantId: sdk.getVariantId(experimentId), partId: 'card' }

    sdk.track.events.trackHover(ref.current, extra)
    const timer = sdk.track.events.trackDwellTime(extra)
    timer.start()

    return () => timer.stop()
  }, [sdk, experimentId])

  return <div ref={ref}>Card</div>
}
```

- `variantId` is read when the effect runs. It is `null` if the experiments have not loaded yet. Listen to `sdk.on('variants:select', ...)` if you need to wait.
- `trackHover` adds listeners to the element and has no way to remove them. Call it once per element.

## All methods

| Method | Event | Extra field |
|--------|-------|-------------|
| `trackView(extra)` | `impression` | |
| `trackClick(extra)` | `click` | |
| `trackConversion(extra)` | `conversion` | |
| `trackTimeToConversion(impressionTimestamp, extra)` | `time_to_conversion` | `timeToConversion` (ms) |
| `trackDwellTime(extra)` returns `{ start, stop }` | `dwell_time`, on `stop()` | `timeOnPage` (seconds) |
| `trackScrollDepth(extra)` | `scroll_depth`, on `beforeunload` | `scrollDepth` (0-100) |
| `trackBounce(extra)` | `bounce`, on `beforeunload` within 5 seconds | `timeOnPage` (seconds) |
| `trackHover(element, extra)` | `hover`, on `mouseleave` | `hoverDuration` (ms) |
| `trackFeedback(rating, extra)` | `feedback` | `rating` |
| `trackPerformanceMetrics(extra)` | `performance`, once the page has loaded | `loadTime` (seconds) |
| `trackError(error, extra)` | `error` | `errorMessage`, `stack` |
| `trackNumericMetric(name, value, extra)` | `name` | `value` |

Time on page, scroll depth and load time are already measured for each viewed experiment. Sending your own for the same experiment adds to them. See [Performance](./PERFORMANCE.md#automatic-page-measurements).

There is no hook or method for viewport visibility.

Details and examples: [Tracking events](https://novykh.github.io/xaiku-sdk/docs/guides/tracking-events).
