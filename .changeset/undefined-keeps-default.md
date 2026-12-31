---
"@xaiku/core": patch
"@xaiku/browser": patch
"@xaiku/node": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

An option passed as `undefined` keeps its default. Before, `store: undefined` moved the browser SDK from `localStorage` to a cookie, and `requestTimeout: undefined` removed the time limit in Node.js.
