# @xaiku/node

## 1.0.6

### Patch Changes

- Updated dependencies [6e9b9fd]
  - @xaiku/shared@1.3.1
  - @xaiku/core@1.0.5

## 1.0.5

### Patch Changes

- 7218889: The assistant guides say what to do when a plan has no forecasts, the plugin README covers Codex, and the package READMEs only show what the packages export.

## 1.0.4

### Patch Changes

- Updated dependencies [aaed87e]
  - @xaiku/shared@1.3.0
  - @xaiku/core@1.0.4

## 1.0.3

### Patch Changes

- Updated dependencies [04c5567]
- Updated dependencies [b071dcb]
  - @xaiku/shared@1.2.0
  - @xaiku/core@1.0.3

## 1.0.2

### Patch Changes

- Updated dependencies [00bc6c3]
  - @xaiku/shared@1.1.1
  - @xaiku/core@1.0.2

## 1.0.1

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

- Updated dependencies [2c9e835]
  - @xaiku/shared@0.0.5
  - @xaiku/core@0.0.5

## 0.0.4

### Patch Changes

- 85897eb: Sending events.
- Updated dependencies [85897eb]
- Updated dependencies [a04cbc5]
  - @xaiku/core@0.0.4
  - @xaiku/shared@0.0.4

## 0.0.3

### Patch Changes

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
