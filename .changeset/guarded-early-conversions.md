---
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

In development with StrictMode, a conversion tracked as the page opens is no longer lost when your own code makes sure to track it only once. Built sites were not affected.
