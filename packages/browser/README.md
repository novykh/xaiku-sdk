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
  apiUrl: 'https://api.xaiku.com',
  pkey: 'your-public-key'
})

// Variants are known once this page load's experiments have arrived
sdk.on('experiments:fetched', () => {
  const headline = sdk.getVariantText('homepage-test', 'headline') ?? 'Welcome to our site!'

  document.getElementById('headline').textContent = headline

  // Record that the experiment was shown, once per page load.
  // The selected variant is filled in; nothing is sent until one is selected.
  sdk.track.events.trackView({ experimentId: 'homepage-test' })
})
```

## Core Features

### Variant Text Display
Get text variants. `getVariantText` returns `null` when there is no variant, so give your own default with `??`:

```javascript
// Basic usage
const buttonText = sdk.getVariantText('cta-test', 'button') ?? 'Sign Up'

// With control group
const headline =
  sdk.getVariantText('hero-test', 'headline', {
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
sdk.track.events.trackView({ experimentId: 'homepage-test' })

// Optional: a view of one part, used only by the per-part charts
sdk.track.events.trackView({ experimentId: 'homepage-test', partId: 'hero-section' })

// Track clicks
sdk.track.events.trackClick({
  experimentId: 'cta-test',
  partId: 'signup-button'
})

// Track conversions with value
sdk.track.events.trackConversion({
  experimentId: 'checkout-flow',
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
      pkey: 'your-public-key'
    })

    // Variants are known once this page load's experiments have arrived
    sdk.on('experiments:fetched', () => {
      const headline = sdk.getVariantText('landing', 'headline') ?? 'Transform Your Business'
      const subtitle = sdk.getVariantText('landing', 'subtitle') ?? 'Join thousands of satisfied customers'
      const ctaText = sdk.getVariantText('landing', 'cta') ?? 'Start Free Trial'

      document.getElementById('headline').textContent = headline
      document.getElementById('subtitle').textContent = subtitle
      document.getElementById('cta-button').textContent = ctaText

      // Record that the experiment was shown
      sdk.track.events.trackView({ experimentId: 'landing' })
    })

    // Track CTA clicks
    document.getElementById('cta-button').addEventListener('click', () => {
      // Track click
      sdk.track.events.trackClick({
        experimentId: 'landing',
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
            experimentId: 'landing',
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

### E-commerce Product Page

```javascript
import xaikuBrowser from '@xaiku/browser'

// Initialize for e-commerce
const sdk = xaikuBrowser({
  pkey: 'ecommerce-key'
})

// Update product page content
function updateProductPage(productId) {
  // Get variant content
  const productTitle = sdk.getVariantText('product', 'title') ?? 'Amazing Product'
  const addToCartText = sdk.getVariantText('product', 'add-to-cart') ?? 'Add to Cart'
  const buyNowText = sdk.getVariantText('product', 'buy-now') ?? 'Buy Now'

  // Update DOM
  document.querySelector('.product-title').textContent = productTitle
  document.querySelector('.add-to-cart-btn').textContent = addToCartText
  document.querySelector('.buy-now-btn').textContent = buyNowText

  // Track product view
  sdk.track.events.trackView({ experimentId: 'product', productId })

  // Track add to cart
  document.querySelector('.add-to-cart-btn').addEventListener('click', () => {
    sdk.track.events.trackClick({
      experimentId: 'product',
      partId: 'add-to-cart',
      productId
    })
    // Add to cart logic...
  })

  // Track purchase conversion
  document.querySelector('.buy-now-btn').addEventListener('click', () => {
    sdk.track.events.trackConversion({
      experimentId: 'product',
      partId: 'purchase',
      productId,
      value: getProductPrice(productId)
    })
    // Purchase logic...
  })
}
```

### Multi-page Application

```javascript
import xaikuBrowser from '@xaiku/browser'

const sdk = xaikuBrowser({
  pkey: 'your-public-key'
})

// Update page content based on route
function updatePageContent(route) {
  switch (route) {
    case '/':
      updateHomePage()
      break
    case '/products':
      updateProductsPage()
      break
    case '/about':
      updateAboutPage()
      break
  }
}

function updateHomePage() {
  // Hero section variants
  const heroHeadline = sdk.getVariantText('homepage', 'hero-headline') ?? 'Welcome to Our Platform'
  const heroSubtext = sdk.getVariantText('homepage', 'hero-subtext') ?? 'The best solution for your needs'

  document.querySelector('#hero h1').textContent = heroHeadline
  document.querySelector('#hero p').textContent = heroSubtext

  // Track page view
  sdk.track.events.trackView({ experimentId: 'homepage' })
}

function updateProductsPage() {
  // Product listing variants
  const listingTitle = sdk.getVariantText('products', 'listing-title') ?? 'Our Products'
  const filterText = sdk.getVariantText('products', 'filter-label') ?? 'Filter by category'

  document.querySelector('#products h1').textContent = listingTitle
  document.querySelector('.filter-label').textContent = filterText

  // Track page view
  sdk.track.events.trackView({ experimentId: 'products' })
}

// Handle navigation
window.addEventListener('popstate', () => {
  updatePageContent(window.location.pathname)
})

// Initial page load
updatePageContent(window.location.pathname)
```

## API Reference

### SDK Initialization
```javascript
const sdk = xaikuBrowser(options)
```

**Options:**
- `pkey` (string) - Your public API key
- `apiUrl` (string) - API endpoint URL (optional)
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
- `value` (number) - Conversion value (trackConversion only)

### Utility Methods
```javascript
// Get current variant for experiment
const variant = sdk.getVariant('experiment-id')

// Get specific variant ID
const variantId = sdk.getVariantId('experiment-id')

// Check if user is in control group
const isControl = sdk.isControl('experiment-id')

// Manually flush tracking events
sdk.track.flush()

// Clean up SDK resources
sdk.destroy()
```

## Features

- **Automatic tracking** - Views tracked when getting variant text
- **Fallback handling** - Graceful degradation when variants fail
- **Lightweight** - Minimal bundle size and performance impact
- **Framework agnostic** - Works with any JavaScript application
- **Automatic batching** - Events are batched and sent efficiently

## Browser Support

- Chrome 60+
- Firefox 60+
- Safari 12+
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