# @xaiku/shared

## 1.3.1-dev.0

### Patch Changes

- fae684a: Fixed: visitors handled by the same server process could share one identity and one variant.

  If you ran experiments with the Next.js or Node package before this version, read this. On a server, every SDK instance kept its visitor id (GUID), variants and experiments in one place shared by the whole process. The first visitor's id and variant stayed there. Later visitors handled by that process got them too, whatever cookies or `guid` they came with.

  What that did to your results:

  - Your split may have been uneven. Visitors of one process got the variant of its first visitor.
  - Your visitor counts may be too low. On Next.js the shared id was passed to the browser, and the browser sent it with every event as `sessionId`. Many visitors could look like one.
  - A process that handled few requests shared less. A process that ran long and handled many shared more.

  Treat results from before the upgrade with care, and rerun what matters.

  Now each SDK instance on a server keeps its own data. Each request gets its own visitor id and its own variant.

  What else changes:

  - `@xaiku/node`: create one instance per request and pass that visitor's `guid`. An instance no longer picks up the id or the variants of an earlier instance.
  - When a fetch of experiments fails, a server instance no longer falls back to experiments that another instance fetched.
  - Runtimes with no `document` that are not servers, such as web workers and React Native, now keep memory storage per instance too. Pass `guid`, or use a custom store, to keep one id across instances there.
  - In a browser page nothing changes. Memory storage is still shared within the page, which belongs to one visitor.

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
