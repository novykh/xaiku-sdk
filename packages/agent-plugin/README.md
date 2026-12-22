# xaiku for AI assistants

Test your copy (headlines, ads, emails) with your AI assistant. xaiku writes the versions and forecasts them, and measures the winner for tests on your website or app.

## Claude Code

Run these two commands in a terminal:

```
claude plugin marketplace add novykh/xaiku-sdk
claude plugin install xaiku@xaiku
```

Then open Claude Code, run `/mcp`, pick xaiku and sign in.

## Claude app

- **Connection only:** in Claude, open Customize, Connectors, add a custom connector with the URL `https://mcp.xaiku.com`, then press Connect and sign in.
- **Connection and guides:** in Claude, open Customize, Plugins, Add, Add marketplace, and enter `novykh/xaiku-sdk`. Or download `xaiku-claude.zip` from the [latest assistant packages release](https://github.com/novykh/xaiku-sdk/releases/tag/agent-plugin-latest) and choose Plugins, Add, Upload plugin.

Marketers can follow [xaiku.com/assistants](https://xaiku.com/assistants). Help: [xaiku.com/support](https://xaiku.com/support).

## Codex

Run these three commands in a terminal. The last one signs you in.

```
codex plugin marketplace add novykh/xaiku-sdk
codex plugin add xaiku@xaiku
codex mcp login xaiku
```

For the connection without the guides:

```
codex mcp add xaiku --url https://mcp.xaiku.com
codex mcp login xaiku
```

## ChatGPT

xaiku is being submitted to ChatGPT's plugin directory. `xaiku-chatgpt.zip` on the same release is the package being reviewed.

## Building the packages

`pnpm build:packages` builds both ZIPs into `dist/` from the same guides. Each plugin release attaches them to its GitHub release automatically.

## What the plugin runs and sends

- **One connection:** `https://mcp.xaiku.com`, xaiku's own server. You sign in with your xaiku account (OAuth). Your assistant sends it what you ask xaiku to do, such as the copy to test, and gets back versions, forecasts and results from your own workspace.
- **One startup hook (Claude Code only):** `hooks/session-start.sh` reads the starting guide from the plugin folder and adds it to the session. It runs locally and sends nothing.
- **Guides:** plain text in `skills/`. They run nothing.

Nothing else is fetched or sent. See [xaiku's privacy policy](https://xaiku.com/privacy-policy).

## Use it

Tell your assistant what you want to test, for example "help me test a headline for my sale email".

xaiku shows results for tests it serves through its SDK on a website or app. For ads and email you publish by hand, xaiku can write and score the versions but cannot import your numbers yet.
