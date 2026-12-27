---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

Fixed: `integrations={{ posthog: true }}` could lose or misdate events that waited for PostHog to start or for the visitor to agree.

- With posthog-js older than 1.260.0, it no longer stores the variant's name for a visitor who has opted out, and it now waits for consent.
- Waiting events are also sent when the visitor leaves or reloads the page right after accepting, and after `XaikuProvider` mounts again.
- They keep the time and page they happened on, so funnels see them in the right order.
- What a visitor does after declining is never sent, even if they accept later on the same page (posthog-js 1.261.4 or newer).
- After `posthog.reset()`, a conversion puts the variant back on later events.
- In test mode, the console says when PostHog cannot be found.
