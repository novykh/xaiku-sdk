---
"@xaiku/browser": patch
---

If you use `@xaiku/react` or `@xaiku/nextjs`, your events were missing browser details: `domain`, `userAgent`, `windowDimensions`, `screenResolution`, `country` and `language`. They were set only on `DOMContentLoaded`, and those packages create the SDK later. Now they are set when the SDK is created, so every event carries them.

Events also carry `webdriver`: what the browser reports in `navigator.webdriver`. It is `true` in browsers driven by Selenium, Playwright, Puppeteer and many test and monitoring tools, your own included. `false` means the browser did not report automation, not that a person is there. Automation that hides itself is not detected. Variants are served the same way to every visitor.
