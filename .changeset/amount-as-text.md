---
"@xaiku/shared": patch
---

A conversion `value` given as text, such as `'49.99'`, reaches PostHog and GA4 as a number. Before, it was left out without a word. For an unclear one, such as `'49,99'`, the conversion is still sent without it, and the console says so.
