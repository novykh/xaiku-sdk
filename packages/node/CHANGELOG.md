# @xaiku/node

## 1.1.3

### Patch Changes

- Updated dependencies [3bc514a]
  - @xaiku/shared@1.6.3
  - @xaiku/core@1.1.3

## 1.1.2

### Patch Changes

- Updated dependencies [5f48aca]
  - @xaiku/shared@1.6.2
  - @xaiku/core@1.1.2

## 1.1.1

### Patch Changes

- cec4000: An option passed as `undefined` keeps its default. Before, `store: undefined` moved the browser SDK from `localStorage` to a cookie, and `requestTimeout: undefined` removed the time limit in Node.js.
- Updated dependencies [cec4000]
- Updated dependencies [cec4000]
  - @xaiku/shared@1.6.1
  - @xaiku/core@1.1.1

## 1.1.0

### Minor Changes

- c3ef69a: TypeScript accepts what the documentation shows: a `store` with only a name, cookie options or a custom store, `sdk.client`, `sdk.storage`, `setVariants`, `offAll` and the rest of the instance, and a server SDK given to the Next.js provider. `@xaiku/core` and `@xaiku/node` now have types of their own.

  `@xaiku/nextjs` 1.5.5 was published without the types of `XaikuProvider`, `Text` and the hooks, so TypeScript refused to import them. They are back, and `makeSdk` from `@xaiku/nextjs` now has typed options.

### Patch Changes

- c3ef69a: Test mode and ids now do what you expect:

  - A `userId` or `orgId` that is a number is sent as text. Before, xaiku refused every event that carried one, and nothing told you.
  - A `testMode` you pass wins over the `xaiku_test` flag in the browser, in its cookie and in the Next.js provider. Before, `testMode: true` could show draft experiments and still count their events as real ones.
  - A page that a Next.js server rendered in test mode counts as test in the browser too. Before, the first page after you turned test mode off showed drafts and counted them as real views.
  - Drafts are stored apart in the browser. Before, a tester who had turned test mode off could still see a stored draft when xaiku did not answer, and it counted as a real view.

- c3ef69a: The browser SDK is more than a quarter smaller: 11.8 KB instead of 16 KB, minified and gzipped.

  - The code is no longer rewritten for browsers the SDK cannot run in. It runs in Chrome 73, Edge 79, Firefox 63, Safari 12.1 and newer. The README named older versions, which was wrong before this release too.
  - Typing on the page no longer fires the SDK's `click` event.
  - The SDK watches the browser's performance entries only once you listen for them. Before, it started about 15 observers on every page. The first listener for a type now also gets the earlier entries, however late you add it, where the browser keeps them, except for `navigation`. `sdk.pos.get(type)` returns nothing until then.
  - Unused internal files are gone from `@xaiku/shared`: `mergeRefs`, `base64`, `track/inViewport` and `request/errorHandler`. They were never documented or exported from the package root, but `@xaiku/shared/base64.js` and the like could be imported. Those paths no longer exist.

- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
- Updated dependencies [c3ef69a]
  - @xaiku/shared@1.6.0
  - @xaiku/core@1.1.0

## 1.0.13

### Patch Changes

- Updated dependencies [a9f57a4]
  - @xaiku/shared@1.5.2
  - @xaiku/core@1.0.12

## 1.0.12

### Patch Changes

- Updated dependencies [8364ed1]
  - @xaiku/shared@1.5.1
  - @xaiku/core@1.0.11

## 1.0.11

### Patch Changes

- Updated dependencies [7bc60fb]
- Updated dependencies [7bc60fb]
  - @xaiku/shared@1.5.0
  - @xaiku/core@1.0.10

## 1.0.10

### Patch Changes

- Updated dependencies [132c103]
  - @xaiku/shared@1.4.0
  - @xaiku/core@1.0.9

## 1.0.9

### Patch Changes

- e3b6104: Fixed: `import makeSdk from '@xaiku/node'` failed in a Node project that uses ES modules, and so did every other SDK package. Node reported `ERR_MODULE_NOT_FOUND` or `ERR_UNSUPPORTED_DIR_IMPORT`. `require` and bundlers such as webpack were not affected.

  Types work in TypeScript projects that use `"module": "nodenext"`, and the types of `@xaiku/shared` no longer point at paths that exist only in our repository. Every package now ships its MIT license, and `@xaiku/core` has a README.

- Updated dependencies [d8bda17]
- Updated dependencies [e3b6104]
  - @xaiku/shared@1.3.4
  - @xaiku/core@1.0.8

## 1.0.8

### Patch Changes

- Updated dependencies [7700f12]
  - @xaiku/shared@1.3.3
  - @xaiku/core@1.0.7

## 1.0.7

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
  - @xaiku/shared@1.3.2
  - @xaiku/core@1.0.6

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
