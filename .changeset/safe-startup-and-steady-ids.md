---
"@xaiku/shared": patch
"@xaiku/core": patch
"@xaiku/browser": patch
"@xaiku/react": patch
"@xaiku/node": patch
"@xaiku/nextjs": patch
---

Fixed: the SDK could break the page or server it runs on, and some visitors could lose their id.

Two changes to check before you upgrade:

- `@xaiku/node` no longer listens for uncaught errors. Before, it logged them and kept your server running. Now Node's default applies again: an uncaught error stops the process, unless your own code handles it.
- If you pass your own `guid`, the `sessionId` on your events changes. Before, events carried the raw value, which could be an email. Now they carry `sdk.guid`, the id that also picks the variant. A visitor active before and after the upgrade can count as two.

In the browser:

- The SDK starts when the browser blocks site data or has no `PerformanceObserver`. Before, it threw, and a React app could go blank.
- Full storage no longer throws an error on your page.
- Cookies work on domains such as `example.co.uk`, and on localhost.
- The cookie store works next to a cookie it cannot decode, and keeps values that hold a semicolon.

On a server:

- A request for experiments stops after 5 seconds, and your page renders with its original copy. Set `requestTimeout` to change it. Before, there was no limit.
- Removed `sdk.client.captureRequestData` from `@xaiku/node`. It was not documented, and it printed every request header to your log, cookies and login tokens included.

For your own visitor ids:

- Every id you pass as `guid` now becomes a valid id. Before, ids such as `user10` became one that changed when it was read back. Visitors with such an id, and no variant stored yet, can get a different variant once after the upgrade.
- A number works like the same digits in a string. Before, a number was ignored and the visitor got a random id.
