---
"@xaiku/shared": patch
"@xaiku/browser": patch
---

Fixed: the browser SDK could get in the way of the page's own navigation, and left parts of itself behind after `destroy()`.

- `destroy()` removes every listener the SDK added, and gives `history.pushState` and `history.replaceState` back. An SDK you create later sees navigation again. Before, only the first one on the page did.
- When `pushState` or `replaceState` fails, your code gets the browser's error. Before, the SDK swallowed it.
- A handler you add with `sdk.on` that throws no longer blocks a navigation or stops the other handlers. The error goes to the console.
- The `hide` event fires when the page is hidden. Before, it also fired when the visitor came back to the tab.

Removed code that never ran, including the DOM proxy. The docs described it, but it did nothing.
