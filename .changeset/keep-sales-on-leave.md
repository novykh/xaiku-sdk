---
"@xaiku/shared": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/nextjs": patch
---

Fewer views and conversions are lost when a visitor leaves:

- A batch that is being sent when the visitor moves to another page now arrives. Before, the browser cancelled it. Very large batches are still sent the ordinary way.
- What the SDK holds is also sent when the page is hidden, on pages that show no experiment too. Phones often close a hidden page without telling it.
