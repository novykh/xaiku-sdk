---
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

`useTrackConversion` and `useTrackClick` no longer lose a call made before the SDK has started, such as a sale tracked in an effect as a thank-you page opens. The call waits and is sent once. The function they return no longer changes when the SDK starts, so an effect that depends on it does not run again.
