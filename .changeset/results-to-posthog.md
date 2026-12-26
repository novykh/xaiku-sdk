---
"@xaiku/shared": minor
"@xaiku/browser": minor
"@xaiku/react": minor
"@xaiku/nextjs": minor
---

Added: `integrations={{ posthog: true }}` also sends each experiment view and conversion to your own PostHog, and puts the variant on the visitor's later PostHog events.

If you installed PostHog from npm, add `window.posthog = posthog` after `posthog.init(...)`. The events go from the visitor's browser straight to your PostHog. Nothing is sent while PostHog capturing is off for the visitor, or in test mode.
