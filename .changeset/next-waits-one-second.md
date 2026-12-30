---
"@xaiku/nextjs": minor
---

When xaiku does not answer, a server-rendered page waits 1 second instead of 5 before it shows your own copy. The browser then asks xaiku itself. Set `requestTimeout` on the provider or on `makeSdk` to change it. It no longer shortens the time the browser waits.
