# @xaiku/node

## 1.0.5-dev.0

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

- Updated dependencies [fae684a]
  - @xaiku/shared@1.3.1-dev.0
  - @xaiku/core@1.0.5-dev.0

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
