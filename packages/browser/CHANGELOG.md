# @xaiku/browser

## 1.1.4-dev.0

### Patch Changes

- fae684a: If you use `@xaiku/react` or `@xaiku/nextjs`, your events were missing browser details: `domain`, `userAgent`, `windowDimensions`, `screenResolution`, `country` and `language`. They were set only on `DOMContentLoaded`, and those packages create the SDK later. Now they are set when the SDK is created, so every event carries them.

  Events also carry `webdriver`: what the browser reports in `navigator.webdriver`. It is `true` in browsers driven by Selenium, Playwright, Puppeteer and many test and monitoring tools, your own included. `false` means the browser did not report automation, not that a person is there. Automation that hides itself is not detected. Variants are served the same way to every visitor.

- Updated dependencies [fae684a]
  - @xaiku/shared@1.3.1-dev.0
  - @xaiku/core@1.0.5-dev.0

## 1.1.3

### Patch Changes

- aaed87e: `sdk.destroy()` no longer throws. It called itself without end, so removing the React provider threw into the app.
- Updated dependencies [aaed87e]
  - @xaiku/shared@1.3.0
  - @xaiku/core@1.0.4

## 1.1.2

### Patch Changes

- 9f1f128: The `xaiku_variants` cookie is written only when the new `variantsCookie` option is set, which the Next.js server provider does. React and Browser sites no longer get the cookie; they keep the visitor's variant in the browser's storage as before. `integrating-the-sdk` says the cookie is set by the Next.js SDK only.
- b071dcb: A returning visitor keeps the variant they already saw when a fetch brings new weights, as long as that variant is still served, and gets its latest text. Only new visitors follow the new weights. A visitor whose variant is no longer served gets a new one.

  On Next.js the server render keeps it too: the browser SDK writes the selected variant of each experiment to a `xaiku_variants` cookie, and the server provider reads it.

- Updated dependencies [04c5567]
- Updated dependencies [b071dcb]
  - @xaiku/shared@1.2.0
  - @xaiku/core@1.0.3

## 1.1.1

### Patch Changes

- Updated dependencies [00bc6c3]
  - @xaiku/shared@1.1.1
  - @xaiku/core@1.0.2

## 1.1.0

### Minor Changes

- 48d0258: Add server-side test mode support. Test mode now uses `sdk.options.testMode` as the single source of truth across browser and server environments. The browser SDK syncs localStorage to a cookie, Next.js middleware forwards it via request header, and the server provider passes it to the SDK. Added `setTestMode()` and `syncTestModeCookie()` helpers. Deprecated `isTestMode()`.

### Patch Changes

- Updated dependencies [48d0258]
  - @xaiku/shared@1.1.0
  - @xaiku/core@1.0.1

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
  - @xaiku/shared@1.0.0
  - @xaiku/core@1.0.0

## 0.0.7

### Patch Changes

- fcb869b: Upgrade npm packages
- Updated dependencies [fcb869b]
  - @xaiku/shared@0.0.7
  - @xaiku/core@0.0.7

## 0.0.6

### Patch Changes

- e96e6c1: Fix lint issues.
- Updated dependencies [e96e6c1]
  - @xaiku/shared@0.0.6
  - @xaiku/core@0.0.6

## 0.0.5

### Patch Changes

- af7afb0: Upgrade packages.
- 2c9e835: Documentation.
- Updated dependencies [2c9e835]
  - @xaiku/shared@0.0.5
  - @xaiku/core@0.0.5

## 0.0.4

### Patch Changes

- 85897eb: Sending events.
- a04cbc5: Cleanup.
- Updated dependencies [85897eb]
- Updated dependencies [a04cbc5]
  - @xaiku/core@0.0.4
  - @xaiku/shared@0.0.4

## 0.0.3

### Patch Changes

- defe646: Analytics hooks.
- Updated dependencies [defe646]
  - @xaiku/core@0.0.3
  - @xaiku/shared@0.0.3

## 0.0.2

### Patch Changes

- 561c3fb: Add tests and fix text component!
- d0755bd: Introduced next js components.
- Updated dependencies [561c3fb]
- Updated dependencies [d0755bd]
  - @xaiku/core@0.0.2
  - @xaiku/shared@0.0.2

## 0.0.1

### Patch Changes

- e7687ed: First release.
- Updated dependencies [e7687ed]
  - @xaiku/core@0.0.1
  - @xaiku/shared@0.0.1
