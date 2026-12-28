# Next.js example

A small shop that tests its headline and button with xaiku, and counts a sale on the thank-you page. It uses the App Router.

## Run it

You don't need a xaiku account. A small stand-in server answers like xaiku and prints what gets counted.

```bash
# from the root of this repository
pnpm install
pnpm build

cd examples/nextjs
cp .env.example .env.local
pnpm stand-in   # leave this running
pnpm dev        # in a second terminal
```

Open http://localhost:3000. You get one of two versions, and keep it when you come back. Open a private window to be a new visitor.

With `pnpm dev`, clicking through to the thank-you page counts two sales, because React runs effects twice in development. The built site (`pnpm build`, then `pnpm start`) counts one.

## Use your own experiment

1. In `.env.local`, set your public key and experiment id, and remove `NEXT_PUBLIC_XAIKU_API_URL`.
2. In `app/hero.js`, use the part ids of your experiment instead of `headline` and `cta`.
3. If the experiment is not live yet, turn on [test mode](https://novykh.github.io/xaiku-sdk/docs/guides/test-mode) in your browser.

To send results to your own PostHog or GA4 too, fill in their ids in `.env.local`.

## Where to look

| File | What it does |
| --- | --- |
| `proxy.js` | Gives each visitor a stable id |
| `app/layout.js` | Picks the version on the server, so the page arrives with it |
| `app/hero.js` | Shows the tested copy. Views are counted for you |
| `app/thank-you/sale.js` | Counts the sale. A reload counts again, so in a real shop count each order once |
| `instrumentation-client.js` | Starts PostHog, if you use it |

## Copy it out of this repository

The versions in `package.json` only work inside this repository. In your copy, replace them:

```bash
npm pkg delete dependencies devDependencies
npm install @xaiku/nextjs next react react-dom @next/third-parties posthog-js
```

## Tests

`pnpm test` builds the site and opens it in Chrome. It uses the SDK built from this repository, so run `pnpm build` at the root first. Ports 3100 and 4100 must be free.
