---
"@xaiku/nextjs": minor
"@xaiku/agent-plugin": patch
---

The visitor id cookie that `xaikuMiddleware` sets (`__xaiku__guid__`) now lasts 365 days after the last visit. Before, it ended when the browser closed, so a returning visitor could count as someone new.

If your cookie notice lists this cookie, update its lifetime. The `integrating-the-sdk` guide lists the new one.
