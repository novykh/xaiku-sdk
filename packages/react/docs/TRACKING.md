# Tracking

What `@xaiku/react` tracks, and the three tracking hooks.

The hooks need `XaikuProvider` above them. They do nothing without it, or without an `experimentId`.

```jsx
import { XaikuProvider, Experiment, Text, useTrackClick, useTrackConversion } from '@xaiku/react'

const experimentId = 'your_experiment_id'

const Pricing = ({ onBuy }) => {
  const trackClick = useTrackClick({ experimentId, partId: 'cta' })
  const trackConversion = useTrackConversion({ experimentId, value: 49.99 })

  const handleClick = async () => {
    trackClick()
    await onBuy()
    trackConversion()
  }

  return (
    <Experiment id={experimentId}>
      <Text id="headline" fallback="Simple pricing">
        {text => <h1>{text}</h1>}
      </Text>
      <button onClick={handleClick}>Buy now</button>
    </Experiment>
  )
}

export default ({ onBuy }) => (
  <XaikuProvider pkey="pk_your_public_key">
    <Pricing onBuy={onBuy} />
  </XaikuProvider>
)
```

## Views

`Experiment` and `Text` send views for you, so most apps never call `useTrackView`.

| Source | Event sent |
|--------|------------|
| `<Experiment id>` | `impression` for the experiment |
| `<Text id>` | `impression` for the experiment, and one with `partId` for the part |
| `useTrackView({ experimentId, variantId, partId })` | `impression`, for the part if `partId` is set |

- A view waits until a variant is selected.
- Each `experimentId`, `variantId` and `partId` combination is sent once per page load. Remounts do not send it again. A reload does.
- `useText` does not send views.

## Clicks and conversions

| Hook | Returns | Event |
|------|---------|-------|
| `useTrackClick({ experimentId, variantId, partId })` | a function | `click` |
| `useTrackConversion({ experimentId, variantId, partId, value })` | a function | `conversion` |

- Nothing is sent until you call the returned function. Every call sends one event.
- A call made before the SDK has started waits for it, so you can track a sale in an effect as a thank-you page opens.
- `variantId` is optional. The selected variant is used.
- Pass `experimentId` to these hooks. They do not read it from `<Experiment>`. Use `useExperimentId()` for that.

## What an event contains

`eventName`, your `experimentId`, `variantId`, `partId` and `value`, plus `pathname`, `referrer`, `framework`, `frameworkVersion`, `sessionId`, `userId` and `orgId`. The URL parameters named in the `searchParams` option are added. In test mode the event has `test: true`.

## Seeing what is sent

Pass `onReport`. It gets the array of events just before it is sent. Provider options are read once, on mount.

```jsx
<XaikuProvider pkey="pk_your_public_key" onReport={events => console.log(events)}>
  <App />
</XaikuProvider>
```

## Send results to PostHog or GA4

Pass `integrations`, and each experiment view and conversion also goes to your own PostHog, your GA4, or both:

```jsx
<XaikuProvider pkey="pk_your_public_key" integrations={{ posthog: true, ga4: true }}>
  <App />
</XaikuProvider>
```

If you installed PostHog from npm, read the [PostHog guide](https://novykh.github.io/xaiku-sdk/docs/guides/posthog) first: it needs one more line. For GA4, see the [GA4 guide](https://novykh.github.io/xaiku-sdk/docs/guides/ga4).

## More

- [Advanced tracking](./ADVANCED_TRACKING.md): the other events
- [Performance](./PERFORMANCE.md): batching and automatic page measurements
- [Error handling](./ERROR_HANDLING.md)
- [Tracking events](https://novykh.github.io/xaiku-sdk/docs/guides/tracking-events)
- [Test mode](https://novykh.github.io/xaiku-sdk/docs/guides/test-mode)
- [`@xaiku/react` reference](https://novykh.github.io/xaiku-sdk/docs/sdk/react)
