---
"@xaiku/nextjs": minor
"@xaiku/react": minor
---

Your server now sends each visitor their variant. No flicker. AI assistants that fetch your page read that variant too.

Before, the HTML from the Next.js server `XaikuProvider` held your original copy, and the browser swapped in the variant after the page loaded. Now `<Text>` and `useText` write the variant into the server HTML, and the browser's first render shows the same text. React no longer finds a difference between the two (a "hydration mismatch"). Tracking works as before: the browser keeps the variant the server chose and reports views, clicks and conversions against it.

Every visitor, human or automated, is assigned a variant the same way. The SDK does not look at who is asking: no user agent, no bot detection. A reader with no cookies gets a newly drawn variant on each visit. A fetch that runs no JavaScript sends no events, so those reads are not recorded.

Most apps need no change. Check these:

- **Caching.** The HTML of these pages now differs between visitors. If a CDN caches these pages, everyone gets one visitor's variant. Check that yours does not cache HTML across visitors.
- **When the fetch fails.** If your server cannot fetch experiments, it sends your original copy. The browser then fetches them itself and swaps the text in, as it did before. A returning visitor keeps the variant their browser remembers.
- **Page source.** The browser gets the visitor's variant and the control variant of each experiment. Other variants' copy is no longer in the page source. Because of that, `sdk.getExperiments()` in the browser now asks the API instead of returning the server's copy.
- **Visitor id (GUID) cookie.** `xaikuMiddleware` now sets the cookie on the response it returns. The browser gets it as before. The page render of the same request can now read it too, so a new visitor's first page uses the id from the cookie. A browser that already holds an id in its own storage keeps that one. The middleware sets no cookie when it has no id to set.
- **Server `makeSdk`.** `makeSdk` from `@xaiku/nextjs/server` now reads the visitor's id cookie and their `xaiku_variants` cookie. In a route handler or a server action it selects the variant the provider rendered for that visitor. Before, it drew a new id. A `guid` you pass still wins. A `guid` prop on the server provider now wins over the cookie too.
- **React without Next.js.** `<Text>` and `useText` read the provider's `variants` prop until the SDK is ready. If you pass `variants` yourself, the first render now shows the variant. If you do not, nothing changes.
