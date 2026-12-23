# @xaiku/react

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
