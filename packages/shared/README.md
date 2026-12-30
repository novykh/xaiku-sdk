# @xaiku/shared

Internal utilities used by the other Xaiku packages. Most apps never import it. Use `@xaiku/browser`, `@xaiku/react`, `@xaiku/nextjs` or `@xaiku/node`.

## Installation

```bash
npm install @xaiku/shared
```

## Exports

| Export | What it does |
|--------|--------------|
| `makeStorage(sdk)` | Returns a store chosen from `sdk.options.store` |
| `stores`, `storeNames` | Store factories and their names: `cookie`, `localStorage`, `sessionStorage`, `memory` |
| `makeListeners()` | Event emitter: `on`, `once`, `off`, `trigger`, `offAll` |
| `makeFnProxy(trigger)` | Wraps functions and triggers events around each call |
| `makeExperiments(sdk)` | Adds experiment and variant methods to `sdk` |
| `getPartText(variant, partId)` | The text of one part of a variant, or `null` |
| `makeTrack(sdk)` | Event buffer and tracking methods (browser only) |
| `makePerformanceObserver(trigger, options)` | `PerformanceObserver` wrapper: `connect`, `disconnect`, `get`, `all` |
| `getGuid(sdk)`, `guidStorageKey` | Visitor ID and its storage key |
| `parsePublicKey(sdk)` | Checks `sdk.pkey`, returns `{ apiUrl, token }` |
| `errorMissingKeyMessage`, `errorInvalidKeyMessage` | Messages thrown by `parsePublicKey` |
| `setTestMode(enabled = true)`, `testModeStorageKey` | Turns test mode on or off |
| `syncTestModeCookie(testMode = isTestMode())` | Writes the test mode setting to its cookie |
| `isTestMode()` | Deprecated. Use `sdk.options.testMode` |
| `syncSelectedVariantsCookie(variants)` | Writes selected variant IDs to a cookie |
| `readSelectedVariantIds(value)`, `selectedVariantsCookieKey` | Parses that cookie's value, and its name |
| `isBrowser()`, `hasDocument()` | Environment checks |
| `getDataFromLocale()` | Returns `{ language, country }` |
| `noop`, `isObject`, `isEmptyObject` | Helpers |

Other modules in `src` are not exported from the package root.

## Storage

A store has synchronous `get`, `set` and `delete` methods.

```js
import { makeStorage } from '@xaiku/shared'

const storage = makeStorage({ options: { store: { name: 'memory' } } })

storage.set('key', { data: 'value' })
storage.get('key') // { data: 'value' }
storage.delete('key')
```

- An unknown or missing `name` means `cookie`.
- An unsupported store falls back to `memory`.
- The cookie store reads `crossSubdomain`, `secure` and `expiresAfterDays` from `options.store`. Their defaults (`true`, `true`, `7`) apply only when `options.store` is not set at all.

A custom store goes in `store.custom`. It needs `supported: true`, and `get` must return what `set` was given.

```js
import { makeStorage } from '@xaiku/shared'

const values = new Map()

const storage = makeStorage({
  options: {
    store: {
      custom: {
        name: 'map',
        supported: true,
        get: key => values.get(key),
        set: (key, value) => values.set(key, value),
        delete: key => values.delete(key),
      },
    },
  },
})
```

## Events

```js
import { makeListeners } from '@xaiku/shared'

const { on, trigger } = makeListeners()

const off = on('greet', name => console.log(name))
trigger('greet', 'world')
off()
```

## Reference

[`@xaiku/shared` documentation](https://novykh.github.io/xaiku-sdk/docs/sdk/shared)

## Development

```bash
pnpm test
pnpm build
pnpm lint
```
