---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

Conversions and clicks are credited to the version the visitor saw in two more cases:

- When they happen before the versions have loaded, they wait for the version instead of being sent without one.
- When they happen on a page whose `experimentIds` list other experiments. The visitor also keeps their version when they return to the first page.
