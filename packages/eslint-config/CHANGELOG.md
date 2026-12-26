# @xaiku/eslint-config

## 0.0.6

### Patch Changes

- e3b6104: Fixed: `@xaiku/eslint-config` and `@xaiku/prettier-config` now install the plugins they import. Before, loading them failed unless you had added those plugins yourself.

  - You need `eslint` 9 for both, and `prettier` 3 for `@xaiku/prettier-config`.
  - `@xaiku/eslint-config` ships `all.eslint.config.mjs`, and no longer lists a file that does not exist.
  - `@xaiku/babel-config` accepts any `@babel/cli` 7, not one exact version.

- Updated dependencies [e3b6104]
  - @xaiku/prettier-config@0.0.5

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
