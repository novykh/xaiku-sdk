---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

`sdk.getExperiments(['id'])` no longer drops the copy of the other experiments the page already shows, and a request that fails drops none.
