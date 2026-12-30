---
"@xaiku/shared": minor
"@xaiku/core": minor
"@xaiku/node": minor
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

TypeScript accepts what the documentation shows: a `store` with only a name, cookie options or a custom store, `sdk.client`, `sdk.storage`, `setVariants`, `offAll` and the rest of the instance, and a server SDK given to the Next.js provider. `@xaiku/core` and `@xaiku/node` now have types of their own.

`@xaiku/nextjs` 1.5.5 was published without the types of `XaikuProvider`, `Text` and the hooks, so TypeScript refused to import them. They are back, and `makeSdk` from `@xaiku/nextjs` now has typed options.
