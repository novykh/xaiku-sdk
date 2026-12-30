---
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

A missing or malformed public key no longer blanks the site. When the SDK cannot start, `XaikuProvider` logs the reason with `console.error` and your own copy stays on the page.
