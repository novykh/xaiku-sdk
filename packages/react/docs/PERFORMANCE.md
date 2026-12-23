# Performance

`@xaiku/react` has no performance hooks. This is what the SDK does by itself and what you can turn off.

## Batching

- Events are sent when 5 are waiting, and every 5 seconds.
- One request holds at most 100 events and 1 MiB.
- On `pagehide` they are sent with `navigator.sendBeacon`.

These limits are not configurable.

Views are sent once per page load for each experiment, variant and part.

## Automatic page measurements

After an experiment's view, the SDK sends:

| Event | Field | When |
|-------|-------|------|
| `performance` | `loadTime` (seconds) | Once, after the page has loaded. Not for experiments first seen after an in-app navigation |
| `dwell_time` | `timeOnPage` (seconds on screen) | Each time the page is hidden, and when the SDK is destroyed |
| `scroll_depth` | `scrollDepth` (percent) | When the page is hidden, again only if the visitor scrolled further |

Later `dwell_time` and `scroll_depth` events of the same visit carry `continued: true` and only what was added. A page that cannot scroll reports 100.

Turn this off with `skipPageMeasures`.

## Web Vitals

CLS, FCP, FID, LCP, INP and TTFB are not collected or sent.

## Options

```jsx
import { XaikuProvider } from '@xaiku/react'

export default ({ children }) => (
  <XaikuProvider
    pkey="pk_your_public_key"
    experimentIds={['your_experiment_id']}
    skipPageMeasures
  >
    {children}
  </XaikuProvider>
)
```

`experimentIds` limits which experiments are fetched. Provider options are read once, on mount.

See [Configuration](https://novykh.github.io/xaiku-sdk/docs/guides/configuration) for all options.
