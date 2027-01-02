# @xaiku/nextjs

## 1.6.4

### Patch Changes

- Updated dependencies [3bc514a]
  - @xaiku/shared@1.6.3
  - @xaiku/node@1.1.3
  - @xaiku/react@1.5.8

## 1.6.3

### Patch Changes

- d2dc1b1: `xaikuMiddleware` no longer sets the visitor cookie on server actions. Next.js refreshes the whole page after an action when a cookie is set, which could reset what was open on the page.

## 1.6.2

### Patch Changes

- 5f48aca: `Text` and `useText` show your own copy again as soon as xaiku answers that an experiment has ended. Before, a returning visitor could see the ended copy until the next page load.
- Updated dependencies [5f48aca]
- Updated dependencies [5f48aca]
  - @xaiku/shared@1.6.2
  - @xaiku/react@1.5.7
  - @xaiku/node@1.1.2

## 1.6.1

### Patch Changes

- cec4000: With cookie storage, the size of the experiments is measured as the cookie holds them, encoded. Before, text with accents, quotes or a non-Latin alphabet could pass the check and still be too large for the browser to keep.
- cec4000: Events from Next.js apps that use `XaikuProvider` carry `framework: "nextjs"` and the Next.js version. Before, they said `react`.
- cec4000: `XaikuProvider` follows props that change after the first render. A new `userId` or `orgId` is on the events that follow, for example after a sign-in without a page load. A new `pkey` or `sdk` replaces the SDK in use.
- cec4000: An option passed as `undefined` keeps its default. Before, `store: undefined` moved the browser SDK from `localStorage` to a cookie, and `requestTimeout: undefined` removed the time limit in Node.js.
- Updated dependencies [cec4000]
- Updated dependencies [cec4000]
- Updated dependencies [cec4000]
  - @xaiku/shared@1.6.1
  - @xaiku/react@1.5.6
  - @xaiku/node@1.1.1

## 1.6.0

### Minor Changes

- c3ef69a: The Next.js server provider does what you ask of it:

  - It follows `experimentIds`. Before, it fetched every running experiment and sent their copy to the browser. If you pass `experimentIds`, check that it lists every experiment the pages under that provider show: the others now show your own copy.
  - `next build` no longer prints `CANNOT GET EXPERIMENTS` errors for pages that read cookies.
  - When no experiment is running, a returning visitor no longer sees the old version for a moment before your own copy.
  - A conversion is still credited on a page that asked for other experiments.

- c3ef69a: When xaiku does not answer, a server-rendered page waits 1 second instead of 5 before it shows your own copy. The browser then asks xaiku itself. Set `requestTimeout` on the provider or on `makeSdk` to change it. It no longer shortens the time the browser waits.

### Patch Changes

- c3ef69a: `sdk.getExperiments(['id'])` no longer drops the copy of the other experiments the page already shows, and a request that fails drops none.
- c3ef69a: Fewer views and conversions are lost when a visitor leaves:

  - A batch that is being sent when the visitor moves to another page now arrives. Before, the browser cancelled it. Very large batches are still sent the ordinary way.
  - What the SDK holds is also sent when the page is hidden, on pages that show no experiment too. Phones often close a hidden page without telling it.

- c3ef69a: Test mode and ids now do what you expect:

  - A `userId` or `orgId` that is a number is sent as text. Before, xaiku refused every event that carried one, and nothing told you.
  - A `testMode` you pass wins over the `xaiku_test` flag in the browser, in its cookie and in the Next.js provider. Before, `testMode: true` could show draft experiments and still count their events as real ones.
  - A page that a Next.js server rendered in test mode counts as test in the browser too. Before, the first page after you turned test mode off showed drafts and counted them as real views.
  - Drafts are stored apart in the browser. Before, a tester who had turned test mode off could still see a stored draft when xaiku did not answer, and it counted as a real view.

- c3ef69a: A missing or malformed public key no longer blanks the site. When the SDK cannot start, `XaikuProvider` logs the reason with `console.error` and your own copy stays on the page.
- c3ef69a: The browser SDK is more than a quarter smaller: 11.8 KB instead of 16 KB, minified and gzipped.

  - The code is no longer rewritten for browsers the SDK cannot run in. It runs in Chrome 73, Edge 79, Firefox 63, Safari 12.1 and newer. The README named older versions, which was wrong before this release too.
  - Typing on the page no longer fires the SDK's `click` event.
  - The SDK watches the browser's performance entries only once you listen for them. Before, it started about 15 observers on every page. The first listener for a type now also gets the earlier entries, however late you add it, where the browser keeps them, except for `navigation`. `sdk.pos.get(type)` returns nothing until then.
  - Unused internal files are gone from `@xaiku/shared`: `mergeRefs`, `base64`, `track/inViewport` and `request/errorHandler`. They were never documented or exported from the package root, but `@xaiku/shared/base64.js` and the like could be imported. Those paths no longer exist.

- c3ef69a: TypeScript accepts what the documentation shows: a `store` with only a name, cookie options or a custom store, `sdk.client`, `sdk.storage`, `setVariants`, `offAll` and the rest of the instance, and a server SDK given to the Next.js provider. `@xaiku/core` and `@xaiku/node` now have types of their own.

  `@xaiku/nextjs` 1.5.5 was published without the types of `XaikuProvider`, `Text` and the hooks, so TypeScript refused to import them. They are back, and `makeSdk` from `@xaiku/nextjs` now has typed options.

- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
  - @xaiku/shared@1.6.0
  - @xaiku/react@1.5.5
  - @xaiku/node@1.1.0

## 1.5.5

### Patch Changes

- e8e37f9: Your assistant is clearer about going live, stopping a test and planning one.

  - It tells you when your site is not connected yet, so you know visitors see only the control. It says visitors see your versions only once the install is confirmed.
  - It can stop a live test, and says first what happens to your copy and your results.
  - If a test would take too long, it suggests a bigger lift, fewer versions or a longer run. Your rough guess for the current rate is enough to start.
  - Ads and emails come labelled Control, #1 and #2, so your numbers are easy to match later.
  - Your developer also learns how to leave test mode.
  - It suggests a 20% lift when you have none in mind, counts your rate the way your channel does, and knows a click only wins when recorded as a conversion.

  The Next.js README says when the provider needs `<Suspense>` around it: only with `cacheComponents` on, where the build fails without it.

## 1.5.4

### Patch Changes

- d2577eb: In development with StrictMode, a conversion tracked as the page opens is no longer lost when your own code makes sure to track it only once. Built sites were not affected.
- Updated dependencies [d2577eb]
  - @xaiku/react@1.5.4

## 1.5.3

### Patch Changes

- a9f57a4: A returning Next.js visitor keeps their version when the server cannot reach xaiku. The browser, which then fetches for itself, now knows which versions the visitor already saw. Before, it could pick another one if the traffic shares had changed, and it could drop the versions of experiments that page did not ask for from the `xaiku_variants` cookie.
- Updated dependencies [a9f57a4]
  - @xaiku/shared@1.5.2
  - @xaiku/node@1.0.13
  - @xaiku/react@1.5.3

## 1.5.2

### Patch Changes

- 2f1b17a: `useTrackConversion` and `useTrackClick` no longer lose a call made before the SDK has started, such as a sale tracked in an effect as a thank-you page opens. The call waits and is sent once. The function they return no longer changes when the SDK starts, so an effect that depends on it does not run again.
- Updated dependencies [2f1b17a]
  - @xaiku/react@1.5.2

## 1.5.1

### Patch Changes

- 8364ed1: Conversions and clicks are credited to the version the visitor saw in two more cases:

  - When they happen before the versions have loaded, they wait for the version instead of being sent without one.
  - When they happen on a page whose `experimentIds` list other experiments. The visitor also keeps their version when they return to the first page.

- Updated dependencies [8364ed1]
  - @xaiku/shared@1.5.1
  - @xaiku/react@1.5.1
  - @xaiku/node@1.0.12

## 1.5.0

### Minor Changes

- 7bc60fb: Added: `integrations={{ ga4: true }}` also sends each experiment view and conversion to your own Google Analytics 4, through the Google tag already on your site. It works together with `posthog: true`.

  Nothing is sent in test mode.

### Patch Changes

- 7bc60fb: Fixed: `integrations={{ posthog: true }}` could lose or misdate events that waited for PostHog to start or for the visitor to agree.

  - With posthog-js older than 1.260.0, it no longer stores the variant's name for a visitor who has opted out, and it now waits for consent.
  - Waiting events are also sent when the visitor leaves or reloads the page right after accepting, and after `XaikuProvider` mounts again.
  - They keep the time and page they happened on, so funnels see them in the right order.
  - What a visitor does after declining is never sent, even if they accept later on the same page (posthog-js 1.261.4 or newer).
  - After `posthog.reset()`, a conversion puts the variant back on later events.
  - In test mode, the console says when PostHog cannot be found.

- Updated dependencies [7bc60fb]
- Updated dependencies [7bc60fb]
  - @xaiku/shared@1.5.0
  - @xaiku/react@1.5.0
  - @xaiku/node@1.0.11

## 1.4.0

### Minor Changes

- 132c103: Added: `integrations={{ posthog: true }}` also sends each experiment view and conversion to your own PostHog, and puts the variant on the visitor's later PostHog events.

  If you installed PostHog from npm, add `window.posthog = posthog` after `posthog.init(...)`. The events go from the visitor's browser straight to your PostHog. Nothing is sent while PostHog capturing is off for the visitor, or in test mode.

### Patch Changes

- Updated dependencies [132c103]
  - @xaiku/shared@1.4.0
  - @xaiku/react@1.4.0
  - @xaiku/node@1.0.10

## 1.3.2

### Patch Changes

- e3b6104: Fixed: `import makeSdk from '@xaiku/node'` failed in a Node project that uses ES modules, and so did every other SDK package. Node reported `ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT`. `require` and bundlers such as webpack were not affected.

  Types work in TypeScript projects that use `"module": "nodenext"`, and the types of `@xaiku/shared` no longer point at paths that exist only in our repository. Every package now ships its MIT license, and `@xaiku/core` has a README.

- Updated dependencies [d8bda17]
- Updated dependencies [e3b6104]
- Updated dependencies [de5f06d]
  - @xaiku/shared@1.3.4
  - @xaiku/react@1.3.2
  - @xaiku/node@1.0.9

## 1.3.1

### Patch Changes

- 7700f12: The guides now show how to keep the visitor id cookie in Next.js. It is on the response that `xaikuMiddleware` returns, so return that response from your proxy, or copy its cookies onto your own. If you call `xaikuMiddleware` and ignore the result, the cookie is lost.
- Updated dependencies [7700f12]
  - @xaiku/shared@1.3.3
  - @xaiku/node@1.0.8
  - @xaiku/react@1.3.1

## 1.3.0

### Minor Changes

- bcd0d00: Your server now sends each visitor their variant. No flicker. AI assistants that fetch your page read that variant too.

  Before, the HTML from the Next.js server `XaikuProvider` held your original copy, and the browser swapped in the variant after the page loaded. Now `<Text>` and `useText` write the variant into the server HTML, and the browser's first render shows the same text. React no longer finds a difference between the two (a "hydration mismatch"). Tracking works as before: the browser keeps the variant the server chose and reports views, clicks and conversions against it.

  Every visitor, human or automated, is assigned a variant the same way. The SDK does not look at who is asking: no user agent, no bot detection. A reader with no cookies gets a newly drawn variant on each visit. A fetch that runs no JavaScript sends no events, so those reads are not recorded.

  Most apps need no change. Check these:

  - **Caching.** The HTML of these pages now differs between visitors. If a CDN caches these pages, everyone gets one visitor's variant. Check that yours does not cache HTML across visitors.
  - **When the fetch fails.** If your server cannot fetch experiments, it sends your original copy. The browser then fetches them itself and swaps the text in, as it did before. A returning visitor keeps the variant their browser remembers.
  - **Page source.** The browser gets the visitor's variant and the control variant of each experiment. Other variants' copy is no longer in the page source. Because of that, `sdk.getExperiments()` in the browser now asks the API instead of returning the server's copy.
  - **Visitor id (GUID) cookie.** `xaikuMiddleware` now sets the cookie on the response it returns. The browser gets it as before. The page render of the same request can now read it too, so a new visitor's first page uses the id from the cookie. A browser that already holds an id in its own storage keeps that one. The middleware sets no cookie when it has no id to set.
  - **Server `makeSdk`.** `makeSdk` from `@xaiku/nextjs/server` now reads the visitor's id cookie and their `xaiku_variants` cookie. In a route handler or a server action it selects the variant the provider rendered for that visitor. Before, it drew a new id. A `guid` you pass still wins. A `guid` prop on the server provider now wins over the cookie too.
  - **React without Next.js.** `<Text>` and `useText` read the provider's `variants` prop until the SDK is ready. If you pass `variants` yourself, the first render now shows the variant. If you do not, nothing changes.

- 3aeb23d: The visitor id cookie that `xaikuMiddleware` sets (`__xaiku__guid__`) now lasts 365 days after the last visit. Before, it ended when the browser closed, so a returning visitor could count as someone new.

  If your cookie notice lists this cookie, update its lifetime. The `integrating-the-sdk` guide lists the new one.

### Patch Changes

- 3aeb23d: Fixed: the SDK could break the page or server it runs on, and some visitors could lose their id.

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

- bcd0d00: Fixed: visitors handled by the same server process could share one identity and one variant.

  If you ran experiments with the Next.js or Node package before this version, read this. On a server, every SDK instance kept its visitor id (GUID), variants and experiments in one place shared by the whole process. The first visitor's id and variant stayed there. Later visitors handled by that process got them too, whatever cookies or `guid` they came with.

  What that did to your results:

  - Your split may have been uneven. Visitors of one process got the variant of its first visitor.
  - Your visitor counts may be too low. On Next.js the shared id was passed to the browser, and the browser sent it with every event as `sessionId`. Many visitors could look like one.
  - A process that handled few requests shared less. A process that ran long and handled many shared more.

  Treat results from before the upgrade with care, and rerun what matters.

  Now each SDK instance on a server keeps its own data. Each request gets its own visitor id and its own variant.

  What else changes:

  - `@xaiku/node`: create one instance per request and pass that visitor's `guid`. An instance no longer picks up the id or the variants of an earlier instance.
  - `@xaiku/node`: `sdk.destroy()` no longer throws.
  - When a fetch of experiments fails, a server instance no longer falls back to experiments that another instance fetched.
  - Runtimes with no `document` that are not servers, such as web workers and React Native, now keep memory storage per instance too. Pass `guid`, or use a custom store, to keep one id across instances there.
  - In a browser page nothing changes. Memory storage is still shared within the page, which belongs to one visitor.

- Updated dependencies [3aeb23d]
- Updated dependencies [bcd0d00]
- Updated dependencies [bcd0d00]
  - @xaiku/shared@1.3.2
  - @xaiku/react@1.3.0
  - @xaiku/node@1.0.7

## 1.2.4

### Patch Changes

- 6e9b9fd: Fixed: after a `once` handler ran, the other handlers of the same event stopped firing.

  TypeScript now gets correct types for everything `@xaiku/react` exports, and with it `@xaiku/nextjs`. Before, `XaikuProvider` and `Experiment` were reported as missing, and the SDK instance lacked methods such as `track` and `getVariantId`. Because your code is now checked against real types, it may show type errors that were hidden before.

  The `@xaiku/shared` README is corrected.

- Updated dependencies [6e9b9fd]
  - @xaiku/react@1.2.3
  - @xaiku/node@1.0.6

## 1.2.3

### Patch Changes

- 7218889: The assistant guides say what to do when a plan has no forecasts, the plugin README covers Codex, and the package READMEs only show what the packages export.
- Updated dependencies [7218889]
  - @xaiku/react@1.2.2
  - @xaiku/node@1.0.5

## 1.2.2

### Patch Changes

- aaed87e: `<Experiment>` and `<Text>` now also record time on page, scroll depth and load time for the experiment, once its view is recorded. Nothing to add in the app; set `skipPageMeasures: true` in the SDK options to turn it off. Removing the provider no longer throws, and it sends the time on page and scroll depth measured so far.
- Updated dependencies [aaed87e]
  - @xaiku/react@1.2.1
  - @xaiku/node@1.0.4

## 1.2.1

### Patch Changes

- 9f1f128: The `xaiku_variants` cookie is written only when the new `variantsCookie` option is set, which the Next.js server provider does. React and Browser sites no longer get the cookie; they keep the visitor's variant in the browser's storage as before. `integrating-the-sdk` says the cookie is set by the Next.js SDK only.
- b071dcb: A returning visitor keeps the variant they already saw when a fetch brings new weights, as long as that variant is still served, and gets its latest text. Only new visitors follow the new weights. A visitor whose variant is no longer served gets a new one.

  On Next.js the server render keeps it too: the browser SDK writes the selected variant of each experiment to a `xaiku_variants` cookie, and the server provider reads it.

- Updated dependencies [04c5567]
  - @xaiku/react@1.2.0
  - @xaiku/node@1.0.3

## 1.2.0

### Minor Changes

- 00bc6c3: `makeSdk` (server) now auto-detects `testMode` from the `xaiku_test` cookie — no need to pass it explicitly. Middleware no longer relays the `x-xaiku-test` header. Server provider passes pre-fetched `variants` to the client provider to support SSR hydration.

### Patch Changes

- Updated dependencies [00bc6c3]
  - @xaiku/react@1.1.0
  - @xaiku/node@1.0.2

## 1.1.0

### Minor Changes

- 48d0258: Add server-side test mode support. Test mode now uses `sdk.options.testMode` as the single source of truth across browser and server environments. The browser SDK syncs localStorage to a cookie, Next.js middleware forwards it via request header, and the server provider passes it to the SDK. Added `setTestMode()` and `syncTestModeCookie()` helpers. Deprecated `isTestMode()`.

### Patch Changes

- @xaiku/node@1.0.1
- @xaiku/react@1.0.1

## 1.0.0

### Major Changes

- 66e325f: Rename project to experiment across all packages.

  ### What changed

  All public APIs, components, hooks, events, and storage keys renamed from `project`/`projects` to `experiment`/`experiments`.

  ### Why

  The domain term "project" was confusing — Xaiku runs A/B testing experiments, not projects. The word "project" is reserved for a future grouping/folder concept.

  ### Breaking changes
  - `@xaiku/shared`: `setProjects` → `setExperiments`, `getProjects` → `getExperiments`, `skipProjects` → `skipExperiments`, `projects:fetched` → `experiments:fetched` event, storage key `__xaiku__projects__` → `__xaiku__experiments__`
  - `@xaiku/react`: `<Project>` → `<Experiment>`, `ProjectContext` → `ExperimentContext`, `useProjectId` → `useExperimentId`, `data-xaiku-projectid` → `data-xaiku-experimentid`
  - `@xaiku/nextjs`: re-exports updated (`Experiment`, `useExperimentId`), server provider uses `getExperiments()` and `skipExperiments`
  - `@xaiku/core`, `@xaiku/browser`, `@xaiku/node`: internal experiment references updated
  - API endpoint: `/api/v1/projects` → `/api/v1/experiments`

  ### How to migrate
  1. Find and replace in your code:
     - `<Project` → `<Experiment`
     - `useProjectId` → `useExperimentId`
     - `ProjectContext` → `ExperimentContext`
     - `setProjects` → `setExperiments`
     - `getProjects` → `getExperiments`
     - `skipProjects: true` → `skipExperiments: true`
  2. Update event listeners: `sdk.on('projects:fetched', ...)` → `sdk.on('experiments:fetched', ...)`
  3. Update HTML attribute selectors: `[data-xaiku-projectid]` → `[data-xaiku-experimentid]`
  4. Clear local storage key `__xaiku__projects__` (now `__xaiku__experiments__`)

### Patch Changes

- Updated dependencies [66e325f]
  - @xaiku/react@1.0.0
  - @xaiku/node@1.0.0

## 0.0.7

### Patch Changes

- fcb869b: Upgrade npm packages
- Updated dependencies [fcb869b]
  - @xaiku/react@0.0.7
  - @xaiku/node@0.0.7

## 0.0.6

### Patch Changes

- e96e6c1: Fix lint issues.
- Updated dependencies [e96e6c1]
  - @xaiku/react@0.0.6
  - @xaiku/node@0.0.6

## 0.0.5

### Patch Changes

- af7afb0: Upgrade packages.
- 2c9e835: Documentation.
- dce1926: Minor fix.
- Updated dependencies [af7afb0]
- Updated dependencies [2c9e835]
  - @xaiku/react@0.0.5
  - @xaiku/node@0.0.5

## 0.0.4

### Patch Changes

- 85897eb: Sending events.
- a04cbc5: Cleanup.
- Updated dependencies [85897eb]
- Updated dependencies [a04cbc5]
  - @xaiku/node@0.0.4
  - @xaiku/react@0.0.4

## 0.0.3

### Patch Changes

- eaa7570: Fix: DynamicServerError.
- 008979d: Rollback: Try fixing DynamicServerError, but still including try-catch on sdk specific functions.
- defe646: Analytics hooks.
- Updated dependencies [defe646]
  - @xaiku/react@0.0.3
  - @xaiku/node@0.0.3

## 0.0.2

### Patch Changes

- 561c3fb: Add tests and fix text component!
- d0755bd: Introduced next js components.
- Updated dependencies [561c3fb]
- Updated dependencies [d0755bd]
  - @xaiku/node@0.0.2
  - @xaiku/react@0.0.2

## 0.0.1

### Patch Changes

- e7687ed: First release.
- Updated dependencies [e7687ed]
  - @xaiku/node@0.0.1
  - @xaiku/react@0.0.1
