---
"@xaiku/browser": patch
---

`sdk.destroy()` no longer throws. It called itself without end, so removing the React provider threw into the app.
