# @xaiku/browser

Vanilla JavaScript SDK for A/B testing and variant display with automatic tracking.

## Installation

```bash
npm install @xaiku/browser
# or
pnpm add @xaiku/browser
```

## Quick Start

```javascript
import xaikuBrowser from '@xaiku/browser'

// Initialize SDK
const sdk = xaikuBrowser({
  pkey: 'pk_your_public_key'
})

// Variants are known once this page load's experiments have arrived
sdk.on('experiments:fetched', () => {
  const headline = sdk.getVariantText('65abc0000000000000000001', 'headline') ?? 'Welcome to our site!'

  document.getElementById('headline').textContent = headline

  // Record that the experiment was shown, once per page load.
  // The selected variant is filled in; nothing is sent until one is selected.
  sdk.track.events.trackView({ experimentId: '65abc0000000000000000001' })
})
```

## Experiment ids

The ids in these examples are made up. xaiku gives each experiment its own id. You find it:

- in the code on the experiment's **Integrate** page, already filled in
- in the address of the experiment in the dashboard, right after `/experiments/`

A name you make up does not work: the page keeps your own copy and nothing is counted.

## Core Features

### Variant Text Display
Get text variants. `getVariantText` returns `null` when there is no variant, so give your own default with `??`:

```javascript
// Basic usage
const buttonText = sdk.getVariantText('65abc0000000000000000001', 'button') ?? 'Sign Up'

// With control group
const headline =
  sdk.getVariantText('65abc0000000000000000001', 'headline', {
    control: false, // or true to force control
  }) ?? 'Default Headline'

// Update DOM
document.querySelector('#hero h1').textContent = headline
document.querySelector('#cta-button').textContent = buttonText
```

### Event Tracking
Simple tracking for marketing metrics:

```javascript
// Track the experiment view (once per page load). This is what conversion rates divide by.
sdk.track.events.trackView({ experimentId: '65abc0000000000000000001' })

// Optional: a view of one part, used only by the per-part charts
sdk.track.events.trackView({ experimentId: '65abc0000000000000000001', partId: 'hero-section' })

// Track clicks
sdk.track.events.trackClick({
  experimentId: '65abc0000000000000000001',
  partId: 'signup-button'
})

// Track conversions. The value goes to PostHog or GA4 if you connected them; xaiku does not store it.
sdk.track.events.trackConversion({
  experimentId: '65abc0000000000000000001',
  partId: 'purchase',
  value: 99.99
})
```

From `@xaiku/browser` 1.1.3 (`@xaiku/react` 1.2.1, `@xaiku/nextjs` 1.2.2; the change is described in the `@xaiku/shared` 1.3.0 changelog), the SDK also measures, after an experiment's view, time on page (seconds), scroll depth (percent) and load time (seconds) for that experiment by itself and sends them when the page is hidden, or when `sdk.destroy()` runs first. Time on page counts only time on screen, and a visitor who comes back to the tab adds to the same visit. It sets no cookie. Pass `skipPageMeasures: true` in the SDK options to turn this off.

## Complete Example

### Landing Page A/B Test

```html
<!DOCTYPE html>
<html>
<head>
  <title>Landing Page Test</title>
</head>
<body>
  <header>
    <h1 id="headline">Loading...</h1>
    <p id="subtitle">Loading...</p>
    <button id="cta-button">Loading...</button>
  </header>

  <script type="module">
    import xaikuBrowser from '@xaiku/browser'

    // Initialize SDK
    const sdk = xaikuBrowser({
      pkey: 'pk_your_public_key'
    })

    // Variants are known once this page load's experiments have arrived
    sdk.on('experiments:fetched', () => {
      const headline = sdk.getVariantText('65abc0000000000000000001', 'headline') ?? 'Transform Your Business'
      const subtitle = sdk.getVariantText('65abc0000000000000000001', 'subtitle') ?? 'Join thousands of satisfied customers'
      const ctaText = sdk.getVariantText('65abc0000000000000000001', 'cta') ?? 'Start Free Trial'

      document.getElementById('headline').textContent = headline
      document.getElementById('subtitle').textContent = subtitle
      document.getElementById('cta-button').textContent = ctaText

      // Record that the experiment was shown
      sdk.track.events.trackView({ experimentId: '65abc0000000000000000001' })
    })

    // Track CTA clicks
    document.getElementById('cta-button').addEventListener('click', () => {
      // Track click
      sdk.track.events.trackClick({
        experimentId: '65abc0000000000000000001',
        partId: 'cta'
      })

      // Handle conversion
      handleSignup()
    })

    async function handleSignup() {
      try {
        const response = await fetch('/api/signup', { method: 'POST' })
        if (response.ok) {
          // Track successful conversion
          sdk.track.events.trackConversion({
            experimentId: '65abc0000000000000000001',
            partId: 'signup',
            value: 29.99
          })
        }
      } catch (error) {
        console.error('Signup failed:', error)
      }
    }
  </script>
</body>
</html>
```

## API Reference

### SDK Initialization
```javascript
const sdk = xaikuBrowser(options)
```

**Options:**
- `pkey` (string) - Your public API key
- `proxyApiUrl` (string) - Your own URL, when you proxy requests to Xaiku (optional)
- `experimentIds` (array) - Pre-load specific experiments (optional)

### Variant Text
```javascript
sdk.getVariantText(experimentId, partId, options)
```

**Parameters:**
- `experimentId` (string) - A/B test experiment ID
- `partId` (string) - Specific part/component ID
- `options.control` (boolean) - Force control group (optional)

Returns the part's text, or `null` when no variant is selected or the part is missing.

### Event Tracking
```javascript
// Track that an experiment was shown: { experimentId, partId? }. Returns false and sends nothing until a variant is selected.
sdk.track.events.trackView(data)

// Track interactions  
sdk.track.events.trackClick(data)

// Track conversions
sdk.track.events.trackConversion(data)
```

**Data object:**
- `experimentId` (string) - A/B test experiment ID
- `partId` (string) - Component ID (optional)
- `variantId` (string) - Variant ID (auto-detected if not provided)
- `value` (number) - Conversion value (trackConversion only). Sent to PostHog and GA4 when `integrations` is on. xaiku counts the conversion but does not store the value

### Utility Methods
```javascript
// Get current variant for experiment
const variant = sdk.getVariant('65abc0000000000000000001')

// Get specific variant ID
const variantId = sdk.getVariantId('65abc0000000000000000001')

// Get the control version, whichever version was selected
const control = sdk.getVariant('65abc0000000000000000001', { control: true })

// Manually flush tracking events
sdk.track.flush()

// Clean up SDK resources
sdk.destroy()
```

## Features

- **Views** - You call `trackView` once the copy is on the page
- **Fallback handling** - Graceful degradation when variants fail
- **Lightweight** - Minimal bundle size and performance impact
- **Framework agnostic** - Works with any JavaScript application
- **Automatic batching** - Events are batched and sent efficiently

## Browser Support

- Chrome 73+
- Firefox 63+
- Safari 12.1+ (iOS 12.2+)
- Edge 79+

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