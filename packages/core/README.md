# @xaiku/core

The base that `@xaiku/browser` and `@xaiku/node` build on. Most apps never import it. Use `@xaiku/browser`, `@xaiku/react`, `@xaiku/nextjs` or `@xaiku/node`.

## Installation

```bash
npm install @xaiku/core
```

## Usage

```js
import makeSdk from '@xaiku/core'

const sdk = makeSdk({ pkey: 'pk_your_public_key' })

sdk.guid // the visitor's id
sdk.destroy()
```

It checks the public key, picks the storage and gives the visitor an id. It does not fetch experiments or record events.

## More

[Reference](https://novykh.github.io/xaiku-sdk/docs/sdk/core).
