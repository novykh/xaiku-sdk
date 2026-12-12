---
name: integrating-the-sdk
description: 'Use when the copy runs on a website, app or landing page. Covers the xaiku SDK snippet, public key, test mode, connection check, and a developer handoff when the user has no code access.'
---

# integrating-the-sdk

## Preconditions

- `going-live` gate passed.
- User is (or has access to) a developer.
- If you cannot open or edit the site's code (for example in a chat app), or the user says a developer will do it, follow "Developer handoff" instead of "Flow".

## Pick the SDK

| Channel | Package |
|---|---|
| React app | `@xaiku/react` |
| Next.js app | `@xaiku/nextjs` |
| Browser / vanilla JS | `@xaiku/browser` |
| Node server | `@xaiku/node` |

Use `@xaiku/react` 1.2.0 or newer, `@xaiku/nextjs` 1.2.1 or newer, or `@xaiku/browser` 1.1.2 or newer. Older versions count a view per text part, so results are wrong.

## What each SDK records

| SDK | View (what conversion rates divide by) | Win (conversion) |
|---|---|---|
| React, Next.js | Automatic. The snippet's `Experiment` and `Text` record one view per page load, once the visitor's version is known. | `useTrackConversion({ experimentId })`, called inside the same `XaikuProvider`. |
| Browser | Read the text inside `sdk.on('experiments:fetched', …)`, as the snippet does, and call `sdk.track.events.trackView({ experimentId })` once inside that same handler. Outside it, a first-time visitor has no version yet and the view is not sent. | `sdk.track.events.trackConversion({ experimentId })`. The visitor's version is filled in. |
| Node | Not recorded. `@xaiku/node` can render the text, but xaiku cannot count views or results from it. Tell the user before they pick it. | Not recorded. |

## Cookies the SDK sets

All are first-party cookies on the user's own site.

| Cookie | Set by | What it is for | Lasts |
|---|---|---|---|
| `xaiku_variants` | Next.js SDK only | Which version this visitor saw, per experiment. It keeps a returning visitor on the same version on server renders when traffic shares change. React and Browser sites remember this in the browser's local storage and set no such cookie. | 365 days |
| `__xaiku__guid__` | Next.js middleware (`xaikuMiddleware`) | A random visitor id, so the server and the browser pick the same version. | The browser session |
| `xaiku_test` | Any browser SDK, only in test mode | Turns test mode on for server renders. | 7 days |

## Tools

- `xaiku_get_integration(orgId, experimentId)` — returns current integration status and the public key.
- `xaiku_create_public_key(orgId)` — creates the workspace public key when there is none and returns `{ publicKey, created }`. When a key already exists it returns that key unchanged, so it is safe to call again.
- `xaiku_get_sdk_snippet(orgId, experimentId, framework)` — returns `{ install, provider, usage }` canonical strings for `react` | `nextjs` | `browser` | `node`, pre-substituted with the experiment's pkey and field list. **This is the only source of truth for SDK code in the plugin.** Do not invent or hand-write SDK snippets.
- `xaiku_check_connection(orgId, experimentId)` — returns `connected: true` or `connected: false`. It only reads; it changes nothing.
- `xaiku_update_integration(orgId, experimentId, integration)` — `integration` is an object with `method` and `status`. Always pass both.
- `xaiku_go_live(orgId, experimentId)` — flips integration to `live`.

## Flow

1. Ask which framework: `react`, `nextjs`, `browser`, or `node`.
2. Call `xaiku_create_public_key`, so the snippet carries a real key instead of the `your-public-key` placeholder. Then call `xaiku_get_sdk_snippet` for that framework. Show the three returned strings to the user — `install` first, then `provider` (React/Next only), then `usage`.
   - On Next.js only: tell the user, in one line, that the SDK sets the `xaiku_variants` cookie to keep each visitor on the version they saw. If their site has a cookie notice or consent banner, suggest they list it there (see "Cookies the SDK sets"). Do not decide for them whether it needs consent.
3. Ask where a **win** happens, in plain words: a click on this same page, or a later page (for example a sign-up confirmation) in the same browser.
   - Record it with the SDK's conversion call from the table above. On a later page in the same browser, set up the SDK there too (mount `XaikuProvider`, or create the browser SDK); the visitor's version is remembered in that browser.
   - If the win happens on another device or another site (for example a sign-in link opened on a phone), tell the user xaiku cannot credit it to a version yet. Do not build your own tracking for it.
4. Test mode: tell them to open the page, run `localStorage.setItem('xaiku_test', 'true')` in the browser console, and reload. On Next.js, reload twice: the server reads a cookie that the browser writes on the first reload. Test mode also serves experiments that are not live yet, and marks the events as test traffic.
5. Call `xaiku_update_integration` with `method: "sdk"` and `status: "testing"`.
6. Ask them to tell you when they've loaded the page, then call `xaiku_check_connection`. If it says `connected: false`, ask them to check test mode and reload, then try again.
7. When it says `connected: true`, flip to `live` with `xaiku_go_live`.
8. Confirm: *"Live. xaiku is now serving variants. Come back to `reading-results` in a few days."* Add one line on automatic traffic: every version starts with an equal share, then xaiku sends more visitors to the copy that is doing better. It is on by default. The user can turn it off on the Integrate page's Traffic split card (`Automatic | By hand`); `reading-results` covers the rest.

## Developer handoff

Use this when you cannot open or edit the site's code (a chat app), or the user says a developer will do it. In a code project, the Flow above stays as it is.

1. Ask which framework the site uses: `react`, `nextjs`, `browser` or `node`. Offer "I don't know, my developer will choose". If they pick that, include `react`, `nextjs` and `browser`. Include `node` only if the user asks for it, and say first that xaiku cannot count views or results from it.
2. Ask where a **win** happens, in plain words: a click on this same page, or a later page (for example a sign-up confirmation) in the same browser. If the win happens on another device or another site, tell the user xaiku cannot credit it to a version yet.
3. Call `xaiku_create_public_key`, then `xaiku_get_sdk_snippet` for each framework you include.
4. Write one message the user can forward, in this order:
   - What the test is, in one sentence.
   - The install line.
   - The provider and usage strings, exactly as returned.
   - What counts as a win, in the user's words, and the call that records it (from "What each SDK records"). For a win on a later page, say the SDK must be set up there too.
   - On Next.js, the one line about the `xaiku_variants` cookie (from Flow step 2).
   - The test-mode steps (from Flow step 4).
   - "Tell me when it is on a page."
5. Say to the user, outside the forwardable block and in plain words, that the block is for their developer and they do not need to read it.
6. Call `xaiku_update_integration` with `method: "sdk"` and `status: "testing"`, then wait.
7. When the user says the developer is done, call `xaiku_check_connection`.
   - `connected: true`: ask the user whether to go live, then follow Flow steps 7 and 8.
   - `connected: false`: write a short follow-up message for the developer, asking them to turn test mode on, reload the page and confirm the snippet is on it. Give it to the user to forward, and check again when they say it is done.

Never ask the marketer to run a command or open a browser console.

## Red flags

| Thought | Reality |
|---|---|
| "I'll generate SDK code from memory" | No. Always call `xaiku_get_sdk_snippet`. It's the single source of truth and includes the right pkey + field list. |
| "The snippet from the tool looks off, I'll tweak it" | No. Tell the user it looks wrong and stop. Do not ship a different snippet. |
| "I'm working in the user's repo, so I'll read the SDK's built files to work out how it works" | No. Use the snippet and the calls named in "What each SDK records". If something the user needs isn't covered, tell them instead of building it. |
| "I'll also call `trackView` for each part" | No. One view per page load is what conversion rates divide by. Part views are only for the per-part charts, and the React `Text` already sends them. |
| "Skip the connection check" | No — going live without a verified connection burns the experiment. |

## Next likely skill

`reading-results` (after real traffic arrives).
