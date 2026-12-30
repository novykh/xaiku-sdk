# @xaiku/react

React components and hooks for A/B testing and variant display with the Xaiku SDK.

## Installation

```bash
npm install @xaiku/react
# or
pnpm add @xaiku/react
```

## Quick Start

```jsx
import React from 'react'
import { XaikuProvider, Text } from '@xaiku/react'

function App() {
  return (
    <XaikuProvider pkey="pk_your_public_key">
      <Text experimentId="65abc0000000000000000001" id="headline" fallback="Welcome!">
        {(text) => <h1>{text}</h1>}
      </Text>
    </XaikuProvider>
  )
}
```

## Experiment ids

The ids in these examples are made up. xaiku gives each experiment its own id. You find it:

- in the code on the experiment's **Integrate** page, already filled in
- in the address of the experiment in the dashboard, right after `/experiments/`

A name you make up does not work: the page keeps your own copy and nothing is counted.

## Core Components

### XaikuProvider
Provides SDK context to child components.

```jsx
<XaikuProvider 
  pkey="pk_your_public_key"
  experimentIds={["65abc0000000000000000001", "65abc0000000000000000002"]}
>
  {/* Your app */}
</XaikuProvider>
```

### Text Component
Displays A/B test variants with automatic view tracking and fallback handling.

```jsx
// Basic usage
<Text experimentId="65abc0000000000000000001" id="button-text" fallback="Click Here" />

// With render prop
<Text experimentId="65abc0000000000000000001" id="headline" fallback="Default Headline">
  {(text) => <h1 className="hero-title">{text}</h1>}
</Text>

// With custom element
<Text experimentId="65abc0000000000000000001" id="cta" fallback="Sign Up">
  <button className="btn-primary" />
</Text>
```

### Experiment Context
Group related variants under an experiment context.

```jsx
import { Experiment } from '@xaiku/react'

<Experiment id="65abc0000000000000000001">
  <Text id="headline" fallback="Welcome" />
  <Text id="subtitle" fallback="Get started today" />
</Experiment>
```

## Tracking Hooks

### useTrackView
Records that an experiment was shown. `Experiment` and `Text` already do this once per page load, after the variant is selected, so most apps never call it.

With no `partId` it records the experiment view, which conversion rates divide by. With a `partId` it records a view of one part, used only by the per-part charts.

```jsx
import { useTrackView } from '@xaiku/react'

function MyComponent() {
  useTrackView({ experimentId: "65abc0000000000000000001" })
  return <div>Custom content</div>
}
```

### useTrackClick
Track user interactions.

```jsx
import { useTrackClick } from '@xaiku/react'

function Button() {
  const trackClick = useTrackClick({ experimentId: "65abc0000000000000000001", partId: "cta" })
  
  return <button onClick={trackClick}>Click me</button>
}
```

### useTrackConversion
Track conversions. The optional `value` goes to PostHog or GA4 when you turned on `integrations`. xaiku counts the conversion but does not store the value.

```jsx
import { useTrackConversion } from '@xaiku/react'

function CheckoutButton() {
  const trackConversion = useTrackConversion({ 
    experimentId: "65abc0000000000000000001",
    partId: "checkout",
    value: 99.99 
  })
  
  const handlePurchase = () => {
    // Process purchase...
    trackConversion() // Track the conversion
  }
  
  return <button onClick={handlePurchase}>Complete Purchase</button>
}
```

## Complete Example

The tracking hooks need the provider above them, so call them in a component inside `XaikuProvider`.

```jsx
import { XaikuProvider, Experiment, Text, useTrackClick, useTrackConversion } from '@xaiku/react'

const experimentId = 'your_experiment_id'

const Hero = ({ onSignup }) => {
  const trackClick = useTrackClick({ experimentId, partId: 'cta' })
  const trackSignup = useTrackConversion({ experimentId })

  const handleClick = async () => {
    trackClick()
    await onSignup()
    trackSignup()
  }

  return (
    <Experiment id={experimentId}>
      <Text id="headline" fallback="Your current headline">
        {text => <h1>{text}</h1>}
      </Text>
      <Text id="cta" fallback="Sign up">
        {text => <button onClick={handleClick}>{text}</button>}
      </Text>
    </Experiment>
  )
}

const App = ({ onSignup }) => (
  <XaikuProvider pkey="pk_your_public_key">
    <Hero onSignup={onSignup} />
  </XaikuProvider>
)
```

## Features

- **Automatic view tracking** - Text components track views once per variant
- **Fallback handling** - Gracefully handles variant loading failures  
- **Deduplication** - Prevents duplicate tracking on re-renders
- **Experiment context** - Groups related variants together
- **Simple API** - Minimal setup for A/B testing

## Development

```bash
# Install dependencies
pnpm install

# Run tests
pnpm test

# Build package
pnpm build

# Lint code
pnpm lint
```

## API Reference

### Components
- `XaikuProvider` - SDK context provider
- `XaikuContext` - React context that holds the SDK instance
- `Text` - A/B test variant display with automatic tracking
- `Experiment` - Experiment context wrapper

### Hooks
- `useExperimentId()` - Get current experiment context
- `useText(experimentId, id, fallback, control)` - Get variant text
- `useTrackView(options)` - Track impressions
- `useTrackClick(options)` - Track clicks
- `useTrackConversion(options)` - Track conversions
