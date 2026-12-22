# @xaiku/node

Read the version of your copy that a visitor should see, from a Node.js server.

**This package only reads versions. It records no views and no conversions.** Record them in the browser with `@xaiku/browser`, `@xaiku/react` or `@xaiku/nextjs`, or your experiment will have no results.

For Next.js, use [`@xaiku/nextjs`](https://www.npmjs.com/package/@xaiku/nextjs). It wraps this package.

## Installation

```bash
npm install @xaiku/node
```

## Usage

The factory is async. It fetches the experiments before it resolves.

```js
import makeSdk from '@xaiku/node'

const sdk = await makeSdk({
  pkey: 'pk_your_public_key',
  experimentIds: ['your_experiment_id'],
  guid: visitorId,
})

const headline = sdk.getVariantText('your_experiment_id', 'headline') ?? 'Your current headline'

sdk.destroy()
```

- **`guid`** decides which version a visitor gets. Pass the same value for the same visitor, from a cookie or session.
- **`getVariantText`** returns `null` when the experiment isn't running, so give your own text with `??`.
- **One instance per visitor.** An instance holds one visitor's versions and keeps what it fetched when it was created.

## More

[Node.js quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/node) and [server-side guide](https://novykh.github.io/xaiku-sdk/docs/guides/server-side).
