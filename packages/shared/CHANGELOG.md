# @xaiku/shared

## 1.6.3

### Patch Changes

- 3bc514a: The version a visitor gets in one experiment no longer affects the version they get in another. Before, a site with two or more experiments could show one version mostly to the visitors of one version in the other. Visitors keep the version their browser remembers; a signed-in person in a new browser may see another version once.

## 1.6.2

### Patch Changes

- 5f48aca: A conversion `value` given as text, such as `'49.99'`, reaches PostHog and GA4 as a number. Before, it was left out without a word. For an unclear one, such as `'49,99'`, the conversion is still sent without it, and the console says so.

## 1.6.1

### Patch Changes

- cec4000: With cookie storage, the size of the experiments is measured as the cookie holds them, encoded. Before, text with accents, quotes or a non-Latin alphabet could pass the check and still be too large for the browser to keep.

## 1.6.0

### Minor Changes

- c3ef69a: The Next.js server provider does what you ask of it:

  - It follows `experimentIds`. Before, it fetched every running experiment and sent their copy to the browser. If you pass `experimentIds`, check that it lists every experiment the pages under that provider show: the others now show your own copy.
  - `next build` no longer prints `CANNOT GET EXPERIMENTS` errors for pages that read cookies.
  - When no experiment is running, a returning visitor no longer sees the old version for a moment before your own copy.
  - A conversion is still credited on a page that asked for other experiments.

- c3ef69a: The browser SDK is more than a quarter smaller: 11.8 KB instead of 16 KB, minified and gzipped.

  - The code is no longer rewritten for browsers the SDK cannot run in. It runs in Chrome 73, Edge 79, Firefox 63, Safari 12.1 and newer. The README named older versions, which was wrong before this release too.
  - Typing on the page no longer fires the SDK's `click` event.
  - The SDK watches the browser's performance entries only once you listen for them. Before, it started about 15 observers on every page. The first listener for a type now also gets the earlier entries, however late you add it, where the browser keeps them, except for `navigation`. `sdk.pos.get(type)` returns nothing until then.
  - Unused internal files are gone from `@xaiku/shared`: `mergeRefs`, `base64`, `track/inViewport` and `request/errorHandler`. They were never documented or exported from the package root, but `@xaiku/shared/base64.js` and the like could be imported. Those paths no longer exist.

- c3ef69a: TypeScript accepts what the documentation shows: a `store` with only a name, cookie options or a custom store, `sdk.client`, `sdk.storage`, `setVariants`, `offAll` and the rest of the instance, and a server SDK given to the Next.js provider. `@xaiku/core` and `@xaiku/node` now have types of their own.

  `@xaiku/nextjs` 1.5.5 was published without the types of `XaikuProvider`, `Text` and the hooks, so TypeScript refused to import them. They are back, and `makeSdk` from `@xaiku/nextjs` now has typed options.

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

## 1.5.2

### Patch Changes

- a9f57a4: A returning Next.js visitor keeps their version when the server cannot reach xaiku. The browser, which then fetches for itself, now knows which versions the visitor already saw. Before, it could pick another one if the traffic shares had changed, and it could drop the versions of experiments that page did not ask for from the `xaiku_variants` cookie.

## 1.5.1

### Patch Changes

- 8364ed1: Conversions and clicks are credited to the version the visitor saw in two more cases:

  - When they happen before the versions have loaded, they wait for the version instead of being sent without one.
  - When they happen on a page whose `experimentIds` list other experiments. The visitor also keeps their version when they return to the first page.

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

## 1.4.0

### Minor Changes

- 132c103: Added: `integrations={{ posthog: true }}` also sends each experiment view and conversion to your own PostHog, and puts the variant on the visitor's later PostHog events.

  If you installed PostHog from npm, add `window.posthog = posthog` after `posthog.init(...)`. The events go from the visitor's browser straight to your PostHog. Nothing is sent while PostHog capturing is off for the visitor, or in test mode.

## 1.3.4

### Patch Changes

- d8bda17: Fixed: the browser SDK could get in the way of the page's own navigation, and left parts of itself behind after `destroy()`.

  - `destroy()` removes every listener the SDK added, and gives `history.pushState` and `history.replaceState` back. An SDK you create later sees navigation again. Before, only the first one on the page did.
  - When `pushState` or `replaceState` fails, your code gets the browser's error. Before, the SDK swallowed it.
  - A handler you add with `sdk.on` that throws no longer blocks a navigation or stops the other handlers. The error goes to the console.
  - The `hide` event fires when the page is hidden. Before, it also fired when the visitor came back to the tab.

  Removed code that never ran, including the DOM proxy. The docs described it, but it did nothing.

- e3b6104: Fixed: `import makeSdk from '@xaiku/node'` failed in a Node project that uses ES modules, and so did every other SDK package. Node reported `ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT`. `require` and bundlers such as webpack were not affected.

  Types work in TypeScript projects that use `"module": "nodenext"`, and the types of `@xaiku/shared` no longer point at paths that exist only in our repository. Every package now ships its MIT license, and `@xaiku/core` has a README.

## 1.3.3

### Patch Changes

- 7700f12: When your public key is missing or not valid, the error now tells you where to find it: in the dashboard, open the workspace menu, then Manage, then API keys. Before, it linked to a page that does not exist.

## 1.3.2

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

## 1.3.1

### Patch Changes

- 6e9b9fd: Fixed: after a `once` handler ran, the other handlers of the same event stopped firing.

  TypeScript now gets correct types for everything `@xaiku/react` exports, and with it `@xaiku/nextjs`. Before, `XaikuProvider` and `Experiment` were reported as missing, and the SDK instance lacked methods such as `track` and `getVariantId`. Because your code is now checked against real types, it may show type errors that were hidden before.

  The `@xaiku/shared` README is corrected.

## 1.3.0

### Minor Changes

- aaed87e: The SDK measures time on page, scroll depth and load time for each experiment by itself, once the experiment's view is recorded, and sends them when the page is hidden, or when the SDK is shut down first. Events are sent in requests of at most 100 events and within the size a beacon or the server accepts, and tracking calls made after `destroy()` do nothing. Time on page counts only the time the page is on screen: a visitor who switches tabs and comes back adds to the same visit (events marked `continued: true`), time in a background tab is not counted, and is not changed by a correction of the device clock. The SDK listens for `pagehide` and no longer for `unload`, so pages stay in the back/forward cache, and a failed request no longer shows as an unhandled rejection on the site. Time on page and load time are now sent in seconds, as xaiku reads them, and a page that cannot scroll reports a scroll depth of 100. Set `skipPageMeasures: true` to turn it off. A site that already calls `trackDwellTime`, `trackScrollDepth` or `trackPerformanceMetrics` should remove those calls, or set `skipPageMeasures: true`, so the values are not sent twice. `integrating-the-sdk` says what is measured and that it sets no cookie.

## 1.2.0

### Minor Changes

- 04c5567: One view per experiment per page load. `Experiment` and `Text` send the experiment view once the variant is known; `Text` keeps a view per part for the per-part charts. `trackView` fills in the selected variant and sends nothing without one, and clicks and conversions no longer send an empty variant. `variants:select` fires after the variants are saved, so listeners can read the selected variant. Experiments are fetched on every page load; the stored copy is used only when the request fails.

### Patch Changes

- b071dcb: A returning visitor keeps the variant they already saw when a fetch brings new weights, as long as that variant is still served, and gets its latest text. Only new visitors follow the new weights. A visitor whose variant is no longer served gets a new one.

  On Next.js the server render keeps it too: the browser SDK writes the selected variant of each experiment to a `xaiku_variants` cookie, and the server provider reads it.

## 1.1.1

### Patch Changes

- 00bc6c3: Fix variant/experiment handling edge cases: guard against empty object falsy bypasses in `getExperiments` and `getVariants`, accept pre-fetched variants via `sdk.options.variants`, simplify experiments initialization.

## 1.1.0

### Minor Changes

- 48d0258: Add server-side test mode support. Test mode now uses `sdk.options.testMode` as the single source of truth across browser and server environments. The browser SDK syncs localStorage to a cookie, Next.js middleware forwards it via request header, and the server provider passes it to the SDK. Added `setTestMode()` and `syncTestModeCookie()` helpers. Deprecated `isTestMode()`.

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

## 0.0.7

### Patch Changes

- fcb869b: Upgrade npm packages

## 0.0.6

### Patch Changes

- e96e6c1: Fix lint issues.

## 0.0.5

### Patch Changes

- 2c9e835: Documentation.

## 0.0.4

### Patch Changes

- 85897eb: Sending events.

## 0.0.3

### Patch Changes

- defe646: Analytics hooks.

## 0.0.2

### Patch Changes

- 561c3fb: Add tests and fix text component!
- d0755bd: Introduced next js components.

## 0.0.1

### Patch Changes

- e7687ed: First release.
