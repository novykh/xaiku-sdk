---
"@xaiku/nextjs": patch
"@xaiku/agent-plugin": patch
---

The guides now show how to keep the visitor id cookie in Next.js. It is on the response that `xaikuMiddleware` returns, so return that response from your proxy, or copy its cookies onto your own. If you call `xaikuMiddleware` and ignore the result, the cookie is lost.
