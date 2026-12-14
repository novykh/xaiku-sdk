---
"@xaiku/shared": minor
"@xaiku/agent-plugin": patch
---

The SDK measures time on page, scroll depth and load time for each experiment by itself, once the experiment's view is recorded, and sends them when the page is hidden, or when the SDK is shut down first. Events are sent in requests of at most 100 events and within the size a beacon or the server accepts, and tracking calls made after `destroy()` do nothing. Time on page counts only the time the page is on screen: a visitor who switches tabs and comes back adds to the same visit (events marked `continued: true`), time in a background tab is not counted, and is not changed by a correction of the device clock. The SDK listens for `pagehide` and no longer for `unload`, so pages stay in the back/forward cache, and a failed request no longer shows as an unhandled rejection on the site. Time on page and load time are now sent in seconds, as xaiku reads them, and a page that cannot scroll reports a scroll depth of 100. Set `skipPageMeasures: true` to turn it off. `integrating-the-sdk` says what is measured and that it sets no cookie.
