---
"@xaiku/browser": patch
"@xaiku/nextjs": patch
"@xaiku/agent-plugin": patch
---

The `xaiku_variants` cookie is written only when the new `variantsCookie` option is set, which the Next.js server provider does. React and Browser sites no longer get the cookie; they keep the visitor's variant in the browser's storage as before. `integrating-the-sdk` says the cookie is set by the Next.js SDK only.
