---
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

`XaikuProvider` follows props that change after the first render. A new `userId` or `orgId` is on the events that follow, for example after a sign-in without a page load. A new `pkey` or `sdk` replaces the SDK in use.
