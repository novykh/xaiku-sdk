---
"@xaiku/nextjs": patch
"@xaiku/shared": patch
"@xaiku/browser": patch
---

A returning Next.js visitor keeps their version when the server cannot reach xaiku. The browser, which then fetches for itself, now knows which versions the visitor already saw. Before, it could pick another one if the traffic shares had changed, and it could drop the versions of experiments that page did not ask for from the `xaiku_variants` cookie.
