---
"@xaiku/shared": minor
"@xaiku/browser": minor
"@xaiku/react": minor
"@xaiku/nextjs": minor
---

Added: `integrations={{ ga4: true }}` also sends each experiment view and conversion to your own Google Analytics 4, through the Google tag already on your site. It works together with `posthog: true`.

Nothing is sent in test mode.
