---
name: integrating-the-sdk
description: Use when the user is on the SDK delivery path — website, app, landing page. Walks them through installing the right xaiku SDK, wiring the provider, pulling the public key, and running a connection check before flipping live.
---

# integrating-the-sdk

## Preconditions

- `going-live` gate passed.
- User is (or has access to) a developer.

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

**Time on page, scroll depth and load time.** From `@xaiku/browser` 1.1.3, `@xaiku/react` 1.2.1 and `@xaiku/nextjs` 1.2.2 (all using `@xaiku/shared` 1.3.0), the SDK measures these for each experiment, once its view is recorded. The change is described in the `@xaiku/shared` 1.3.0 changelog. Time on page and load time are in seconds, scroll depth is a percent from 0 to 100. Time on page counts only the time the page is on screen. Time on page and scroll depth are sent when the visitor leaves or hides the tab, or when the SDK is shut down first (a React app that unmounts the provider). A visitor who comes back adds to the same visit. Load time is sent once. None of them sets a cookie. On those versions, do not call `trackDwellTime`, `trackScrollDepth` or `trackPerformanceMetrics` for this, and set `skipPageMeasures: true` in the SDK options to turn it off. On older versions nothing is measured by itself: the manual functions are the only way, and they send milliseconds, which xaiku does not read as seconds. Check the installed version first, and suggest upgrading rather than calling the manual functions.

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
