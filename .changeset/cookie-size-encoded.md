---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

With cookie storage, the size of the experiments is measured as the cookie holds them, encoded. Before, text with accents, quotes or a non-Latin alphabet could pass the check and still be too large for the browser to keep.
