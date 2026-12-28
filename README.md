# Xaiku SDK

[Xaiku](https://xaiku.com) writes distinct versions of your marketing copy, tests them on your site and sends more visitors to the version that works. This repository holds the SDKs that show the copy and count the results, plus the plugin that lets you run it all from an AI assistant.

- [Documentation](https://novykh.github.io/xaiku-sdk/)
- Get your public key: in the [dashboard](https://xaiku.com/dashboard), open the workspace menu, then **Manage**, then **API keys**. In a team, only admins can create or change keys.

## Use it from Claude or Codex

Connect once, then ask: "Test my homepage headline with xaiku."

**Claude Code**

```bash
claude plugin marketplace add novykh/xaiku-sdk
claude plugin install xaiku@xaiku
```

Then open Claude Code, run `/mcp`, pick xaiku and sign in.

**Codex**

```bash
codex plugin marketplace add novykh/xaiku-sdk
codex plugin add xaiku@xaiku
codex mcp login xaiku
```

The [plugin README](./packages/agent-plugin/README.md) covers the Claude app and connecting without the guides.

## Add it to your code

| Your site | Package | Start here |
| --- | --- | --- |
| Next.js | [`@xaiku/nextjs`](./packages/nextjs/README.md) | [Quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/nextjs) |
| React | [`@xaiku/react`](./packages/react/README.md) | [Quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/react) |
| Any website | [`@xaiku/browser`](./packages/browser/README.md) | [Quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/browser) |
| Node.js server | [`@xaiku/node`](./packages/node/README.md) | [Quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/node) |

```bash
npm install @xaiku/react
```

```jsx
import { XaikuProvider, Experiment, Text } from '@xaiku/react'

const App = () => (
  <XaikuProvider pkey="pk_your_public_key">
    <Experiment id="your_experiment_id">
      <Text id="headline" fallback="Your current headline">
        {text => <h1>{text}</h1>}
      </Text>
    </Experiment>
  </XaikuProvider>
)
```

Want to see it working first? The [Next.js example](./examples/nextjs/README.md) runs without a Xaiku account.

Always set `fallback`. Visitors see it while the experiment loads, or when it isn't running.

## What happens while a test runs

- **Views are counted for you** in React and Next.js. In plain JavaScript you call `trackView`.
- **You mark the conversion.** Call the conversion hook or `trackConversion` where the visitor does what you want.
- **Visitors keep their version** while it is still being served.
- **Traffic can follow the results.** With automatic traffic on, Xaiku changes the shares as results come in. You don't redeploy.
- **You promote the winner** in the dashboard or from your assistant. It then gets all the traffic.

`@xaiku/node` only reads versions. Record views and conversions in the browser.

## Packages

| Package | What it is |
| --- | --- |
| `@xaiku/nextjs`, `@xaiku/react`, `@xaiku/browser`, `@xaiku/node` | The SDKs above |
| `@xaiku/core`, `@xaiku/shared` | What the SDKs are built on |
| [`@xaiku/agent-plugin`](./packages/agent-plugin/README.md) | The plugin for AI assistants |

## Development

Needs Node.js 22.12 or newer and pnpm 10 or newer.

```bash
git clone https://github.com/novykh/xaiku-sdk.git
cd xaiku-sdk
pnpm install
pnpm build
pnpm test
pnpm lint
```

Run `pnpm changes` to describe a change that needs a release.

## Help

[xaiku.com/support](https://xaiku.com/support) or [GitHub issues](https://github.com/novykh/xaiku-sdk/issues).

## License

MIT
