---
'@xaiku/nextjs': patch
---

`xaikuMiddleware` no longer sets the visitor cookie on server actions. Next.js refreshes the whole page after an action when a cookie is set, which could reset what was open on the page.
