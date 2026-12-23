# Error handling

`@xaiku/react` has no error boundary or error-safe component. This is what it does when something fails.

## Variants

| Situation | Result |
|-----------|--------|
| SDK not created yet | `Text` and `useText` show the fallback |
| Fetching experiments fails | The error is logged with `console.error`. Experiments saved in storage are used, if any |
| Experiment or part not found | The fallback is shown |
| `Text` with no `experimentId` and no `<Experiment>` | A warning is logged and the `fallback` prop is rendered. `children` are ignored |

Always give `Text` a fallback.

The `dev: true` option logs missing variants and parts. It also sends all requests to `http://localhost:3000/api/v1/`, so use it only against a local server.

## Sending events

A failed or blocked request is dropped without retrying. An error thrown by your `onReport` is caught and logged. An event that cannot be turned into JSON is dropped and logged.

## A missing or invalid key

The SDK throws if `pkey` is missing or does not start with `pk_`. `XaikuProvider` creates the SDK in an effect, so a React error boundary can catch it. Without a provider, `Text` shows its fallback, so you can render the app without one.

```jsx
import { Component } from 'react'
import { XaikuProvider } from '@xaiku/react'

class XaikuBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    const { failed } = this.state
    const { pkey, children } = this.props

    return failed ? children : <XaikuProvider pkey={pkey}>{children}</XaikuProvider>
  }
}
```

This boundary also catches errors thrown by `children`, and renders them again without the provider. Give your app its own boundary inside it.

Calling the default export of `@xaiku/react` outside a browser also throws.

## Tracking your own errors

Errors are not collected automatically. Report them with `trackError`.

```jsx
import { Component } from 'react'
import { XaikuContext } from '@xaiku/react'

export class TrackedBoundary extends Component {
  static contextType = XaikuContext

  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    const { experimentId } = this.props

    this.context?.track.events.trackError(error, {
      experimentId,
      variantId: this.context.getVariantId(experimentId),
    })
  }

  render() {
    const { failed } = this.state
    const { fallback, children } = this.props

    return failed ? fallback : children
  }
}
```

The event is named `error` and carries `errorMessage` and `stack`.
