---
"@xaiku/eslint-config": patch
"@xaiku/prettier-config": patch
"@xaiku/babel-config": patch
---

Fixed: `@xaiku/eslint-config` and `@xaiku/prettier-config` now install the plugins they import. Before, loading them failed unless you had added those plugins yourself.

- You need `eslint` 9 for both, and `prettier` 3 for `@xaiku/prettier-config`.
- `@xaiku/eslint-config` ships `all.eslint.config.mjs`, and no longer lists a file that does not exist.
- `@xaiku/babel-config` accepts any `@babel/cli` 7, not one exact version.
