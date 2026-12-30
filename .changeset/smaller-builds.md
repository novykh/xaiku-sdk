---
"@xaiku/babel-config": minor
"@xaiku/shared": minor
"@xaiku/core": patch
"@xaiku/browser": minor
"@xaiku/react": patch
"@xaiku/nextjs": patch
"@xaiku/node": patch
---

The browser SDK is more than a quarter smaller: 11.8 KB instead of 16 KB, minified and gzipped.

- The code is no longer rewritten for browsers the SDK cannot run in. It runs in Chrome 73, Edge 79, Firefox 63, Safari 12.1 and newer. The README named older versions, which was wrong before this release too.
- Typing on the page no longer fires the SDK's `click` event.
- The SDK watches the browser's performance entries only once you listen for them. Before, it started about 15 observers on every page. The first listener for a type now also gets the earlier entries, however late you add it, where the browser keeps them, except for `navigation`. `sdk.pos.get(type)` returns nothing until then.
- Unused internal files are gone from `@xaiku/shared`: `mergeRefs`, `base64`, `track/inViewport` and `request/errorHandler`. They were never documented or exported from the package root, but `@xaiku/shared/base64.js` and the like could be imported. Those paths no longer exist.
