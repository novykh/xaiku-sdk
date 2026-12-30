# @xaiku/babel-config

## 0.1.0

### Minor Changes

- c3ef69a: The browser SDK is more than a quarter smaller: 11.8 KB instead of 16 KB, minified and gzipped.

  - The code is no longer rewritten for browsers the SDK cannot run in. It runs in Chrome 73, Edge 79, Firefox 63, Safari 12.1 and newer. The README named older versions, which was wrong before this release too.
  - Typing on the page no longer fires the SDK's `click` event.
  - The SDK watches the browser's performance entries only once you listen for them. Before, it started about 15 observers on every page. The first listener for a type now also gets the earlier entries, however late you add it, where the browser keeps them, except for `navigation`. `sdk.pos.get(type)` returns nothing until then.
  - Unused internal files are gone from `@xaiku/shared`: `mergeRefs`, `base64`, `track/inViewport` and `request/errorHandler`. They were never documented or exported from the package root, but `@xaiku/shared/base64.js` and the like could be imported. Those paths no longer exist.

## 0.0.6

### Patch Changes

- e3b6104: Fixed: `@xaiku/eslint-config` and `@xaiku/prettier-config` now install the plugins they import. Before, loading them failed unless you had added those plugins yourself.

  - You need `eslint` 9 for both, and `prettier` 3 for `@xaiku/prettier-config`.
  - `@xaiku/eslint-config` ships `all.eslint.config.mjs`, and no longer lists a file that does not exist.
  - `@xaiku/babel-config` accepts any `@babel/cli` 7, not one exact version.

## 0.0.5

### Patch Changes

- 8984a92: Update the Babel packages they depend on to the latest 7.29 releases, and `babel-plugin-module-resolver` to 5.0.3.

## 0.0.4

### Patch Changes

- fcb869b: Upgrade npm packages

## 0.0.3

### Patch Changes

- af7afb0: Upgrade packages.

## 0.0.2

### Patch Changes

- 561c3fb: Add tests and fix text component!

## 0.0.1

### Patch Changes

- e7687ed: First release.
- Updated dependencies [e7687ed]
  - @xaiku/babel-config@0.0.1
