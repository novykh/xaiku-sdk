# @xaiku/react

## 1.5.4

### Patch Changes

- d2577eb: In development with StrictMode, a conversion tracked as the page opens is no longer lost when your own code makes sure to track it only once. Built sites were not affected.

## 1.5.3

### Patch Changes

- Updated dependencies [a9f57a4]
  - @xaiku/browser@1.3.2

## 1.5.2

### Patch Changes

- 2f1b17a: `useTrackConversion` and `useTrackClick` no longer lose a call made before the SDK has started, such as a sale tracked in an effect as a thank-you page opens. The call waits and is sent once. The function they return no longer changes when the SDK starts, so an effect that depends on it does not run again.

## 1.5.1

### Patch Changes

- 8364ed1: Conversions and clicks are credited to the version the visitor saw in two more cases:

  - When they happen before the versions have loaded, they wait for the version instead of being sent without one.
  - When they happen on a page whose `experimentIds` list other experiments. The visitor also keeps their version when they return to the first page.

- Updated dependencies [8364ed1]
  - @xaiku/browser@1.3.1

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
  - @xaiku/browser@1.3.0

## 1.4.0

### Minor Changes

- 132c103: Added: `integrations={{ posthog: true }}` also sends each experiment view and conversion to your own PostHog, and puts the variant on the visitor's later PostHog events.

  If you installed PostHog from npm, add `window.posthog = posthog` after `posthog.init(...)`. The events go from the visitor's browser straight to your PostHog. Nothing is sent while PostHog capturing is off for the visitor, or in test mode.

### Patch Changes

- Updated dependencies [132c103]
  - @xaiku/browser@1.2.0

## 1.3.2

### Patch Changes

- e3b6104: Fixed: `import makeSdk from '@xaiku/node'` failed in a Node project that uses ES modules, and so did every other SDK package. Node reported `ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT`. `require` and bundlers such as webpack were not affected.

  Types work in TypeScript projects that use `"module": "nodenext"`, and the types of `@xaiku/shared` no longer point at paths that exist only in our repository. Every package now ships its MIT license, and `@xaiku/core` has a README.

- de5f06d: The README examples use a key in the `pk_` format the SDK accepts.
- Updated dependencies [d8bda17]
- Updated dependencies [e3b6104]
- Updated dependencies [de5f06d]
  - @xaiku/browser@1.1.8

## 1.3.1

### Patch Changes

- @xaiku/browser@1.1.7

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

- Updated dependencies [bcd0d00]
- Updated dependencies [3aeb23d]
  - @xaiku/browser@1.1.6

## 1.2.3

### Patch Changes

- 6e9b9fd: Fixed: after a `once` handler ran, the other handlers of the same event stopped firing.

  TypeScript now gets correct types for everything `@xaiku/react` exports, and with it `@xaiku/nextjs`. Before, `XaikuProvider` and `Experiment` were reported as missing, and the SDK instance lacked methods such as `track` and `getVariantId`. Because your code is now checked against real types, it may show type errors that were hidden before.

  The `@xaiku/shared` README is corrected.

- Updated dependencies [6e9b9fd]
  - @xaiku/browser@1.1.5

## 1.2.2

### Patch Changes

- 7218889: The assistant guides say what to do when a plan has no forecasts, the plugin README covers Codex, and the package READMEs only show what the packages export.
- Updated dependencies [7218889]
  - @xaiku/browser@1.1.4

## 1.2.1

### Patch Changes

- aaed87e: `<Experiment>` and `<Text>` now also record time on page, scroll depth and load time for the experiment, once its view is recorded. Nothing to add in the app; set `skipPageMeasures: true` in the SDK options to turn it off. Removing the provider no longer throws, and it sends the time on page and scroll depth measured so far.
- Updated dependencies [aaed87e]
  - @xaiku/browser@1.1.3

## 1.2.0

### Minor Changes

- 04c5567: One view per experiment per page load. `Experiment` and `Text` send the experiment view once the variant is known; `Text` keeps a view per part for the per-part charts. `trackView` fills in the selected variant and sends nothing without one, and clicks and conversions no longer send an empty variant. `variants:select` fires after the variants are saved, so listeners can read the selected variant. Experiments are fetched on every page load; the stored copy is used only when the request fails.

### Patch Changes

- Updated dependencies [9f1f128]
- Updated dependencies [b071dcb]
  - @xaiku/browser@1.1.2

## 1.1.0

### Minor Changes

- 00bc6c3: Rename `useSDK` export to `useSdk` for consistent naming convention. Add SDK instance cleanup on provider unmount. Switch from `useLayoutEffect` to `useEffect` in `useText` for SSR compatibility. Provider now accepts `variants` prop to support server-side pre-fetched variants.

### Patch Changes

- @xaiku/browser@1.1.1

## 1.0.1

### Patch Changes

- Updated dependencies [48d0258]
  - @xaiku/browser@1.1.0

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
  - @xaiku/browser@1.0.0

## 0.0.7

### Patch Changes

- fcb869b: Upgrade npm packages
- Updated dependencies [fcb869b]
  - @xaiku/browser@0.0.7

## 0.0.6

### Patch Changes

- e96e6c1: Fix lint issues.
- Updated dependencies [e96e6c1]
  - @xaiku/browser@0.0.6

## 0.0.5

### Patch Changes

- af7afb0: Upgrade packages.
- 2c9e835: Documentation.
- Updated dependencies [af7afb0]
- Updated dependencies [2c9e835]
  - @xaiku/browser@0.0.5

## 0.0.4

### Patch Changes

- 85897eb: Sending events.
- a04cbc5: Cleanup.
- Updated dependencies [85897eb]
- Updated dependencies [a04cbc5]
  - @xaiku/browser@0.0.4

## 0.0.3

### Patch Changes

- defe646: Analytics hooks.
- Updated dependencies [defe646]
  - @xaiku/browser@0.0.3

## 0.0.2

### Patch Changes

- 561c3fb: Add tests and fix text component!
- d0755bd: Introduced next js components.
- Updated dependencies [561c3fb]
- Updated dependencies [d0755bd]
  - @xaiku/browser@0.0.2

## 0.0.1

### Patch Changes

- e7687ed: First release.
- Updated dependencies [e7687ed]
  - @xaiku/browser@0.0.1
