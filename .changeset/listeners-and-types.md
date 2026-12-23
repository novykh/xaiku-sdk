---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

Fixed: after a `once` handler ran, the other handlers of the same event stopped firing.

TypeScript now gets correct types for everything `@xaiku/react` exports, and with it `@xaiku/nextjs`. Before, `XaikuProvider` and `Experiment` were reported as missing, and the SDK instance lacked methods such as `track` and `getVariantId`. Because your code is now checked against real types, it may show type errors that were hidden before.

The `@xaiku/shared` README is corrected.
