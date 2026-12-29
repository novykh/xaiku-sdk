---
name: integrating-the-sdk
description: 'Use when a xaiku experiment runs on a website, app or landing page. Covers the SDK snippet, public key, test mode, connection check, and a developer handoff when the user has no code access.'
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
| Next.js app | `@xaiku/nextjs`. It needs Next.js 16. |
| Browser / vanilla JS | `@xaiku/browser` |
| Node server | `@xaiku/node` |

Use `@xaiku/react` 1.2.0 or newer, `@xaiku/nextjs` 1.2.1 or newer, or `@xaiku/browser` 1.1.2 or newer. Older versions count a view per text part, so results are wrong.

## What each SDK records

| SDK | View (what conversion rates divide by) | Win (conversion) |
|---|---|---|
| React, Next.js | Automatic. The snippet's `Experiment` and `Text` record one view per page load, once the visitor's version is known. | `useTrackConversion({ experimentId })`, called inside the same `XaikuProvider`. |
| Browser | Read the text inside `sdk.on('experiments:fetched', …)`, as the snippet does, and call `sdk.track.events.trackView({ experimentId })` once inside that same handler. Outside it, a first-time visitor has no version yet and the view is not sent. | `sdk.track.events.trackConversion({ experimentId })`. The visitor's version is filled in. |
| Node | Not recorded. The snippet makes one SDK per visitor, with an id the site keeps for them. `@xaiku/node` can render the text, but xaiku cannot count views or results from it. Tell the user before they pick it. | Not recorded. |

**Time on page, scroll depth and load time.** From `@xaiku/browser` 1.1.3, `@xaiku/react` 1.2.1 and `@xaiku/nextjs` 1.2.2 (all using `@xaiku/shared` 1.3.0), the SDK measures these for each experiment, once its view is recorded. The change is described in the `@xaiku/shared` 1.3.0 changelog. Time on page and load time are in seconds, scroll depth is a percent from 0 to 100. Time on page counts only the time the page is on screen. Time on page and scroll depth are sent when the visitor leaves or hides the tab, or when the SDK is shut down first (a React app that unmounts the provider). A visitor who comes back adds to the same visit. Load time is sent once. None of them sets a cookie. On those versions, do not call `trackDwellTime`, `trackScrollDepth` or `trackPerformanceMetrics` for this, and set `skipPageMeasures: true` in the SDK options to turn it off. On older versions nothing is measured by itself: the manual functions are the only way, and they send milliseconds, which xaiku does not read as seconds. Check the installed version first, and suggest upgrading rather than calling the manual functions.

## Cookies the SDK sets

All are first-party cookies on the user's own site.

| Cookie | Set by | What it is for | Lasts |
|---|---|---|---|
| `xaiku_variants` | Next.js SDK only | Which version this visitor saw, per experiment. It keeps a returning visitor on the same version on server renders when traffic shares change. React and Browser sites remember this in the browser's local storage and set no such cookie. | 365 days |
| `__xaiku__guid__` | Next.js middleware (`xaikuMiddleware`) | A random visitor id, so the server and the browser pick the same version. | 365 days after the last visit. Before `@xaiku/nextjs` 1.3.0, the browser session |
| `xaiku_test` | Any browser SDK, only in test mode | Turns test mode on for server renders. | 7 days |

## Next.js setup

The `provider` snippet has all of it: the key, the provider in the layout, and the proxy, both for a site without a `proxy.js` and for one that already has one.

- `xaikuMiddleware` sets the `__xaiku__guid__` cookie on the response it returns. If the site calls it and ignores the result, the cookie is lost. A site with its own proxy copies only the cookies, onto whatever response it returns.
- `<Suspense>` around `XaikuProvider` is only for a site with `cacheComponents` on in its `next.config`: new projects have it, and do not build without it. On any other site leave `<Suspense>` out, as the comment in the snippet says, or missing pages and redirects answer with status 200.

## Sending results to PostHog or GA4

If the site uses PostHog or Google Analytics 4 (GA4), xaiku can also send each view and conversion to the site's own account, so the user can follow each version's visitors there. Offer it when you see either one in the site's code or the user mentions it. Turn it on only if the user wants it.

- Pass `integrations: ["posthog"]`, `["ga4"]` or both to `xaiku_get_sdk_snippet`. It needs `@xaiku/react` 1.5.0, `@xaiku/nextjs` 1.5.0 or `@xaiku/browser` 1.3.0, or newer. Move a site that already sends to PostHog from an older version to these: with posthog-js before 1.260.0, that version stored the variant's name for visitors who had opted out. It is refused for `node`, which records nothing.
- PostHog: give the code in `integrations.posthog` only when PostHog was installed from npm (the posthog-js package). PostHog's script snippet needs nothing more. If you cannot tell, include it with its comment.
- GA4: there is no extra code. The page needs Google's tag with a `config` line for an id that starts with `G-`, or `GoogleAnalytics` from Next.js third-parties. A site with only Google Tag Manager is not supported yet: say so.
- Both then get `xaiku_variant_shown` and `xaiku_conversion`, each with the version's name in `variant`, for example `#2 (9f3a1c)`. In PostHog, the visitor's later events on the same site carry it too, in `xaiku_<experimentId>`. In GA4, the user must register `variant` and `experiment_id` as event-scoped custom dimensions before reports show them.
- Consent: nothing goes to PostHog while capturing is off for the visitor. For GA4, Google's Consent Mode decides once the tag is set up. Do not decide for the user what their consent banner must cover.
- In test mode nothing is sent. The browser console shows what would have been sent, so a test visit never appears in PostHog or GA4. Do not treat that as a broken install. If the console only says it is waiting for PostHog or GA4, that tool is not set up on the page, or the visitor has not agreed.
- The winner still comes from xaiku (see `reading-results`).

## Tools

- `xaiku_get_integration(orgId, experimentId)` — returns current integration status and the public key.
- `xaiku_create_public_key(orgId)` — creates the workspace public key when there is none and returns `{ publicKey, created }`. In a team workspace only admins can create it; anyone else gets `Only admins can create or change keys.` When a key already exists it returns that key unchanged, so it is safe to call again.
- `xaiku_get_sdk_snippet(orgId, experimentId, framework, integrations?)` — returns `{ install, provider, usage, records, warnings? }` for `react` | `nextjs` | `browser` | `node`, pre-substituted with the experiment's pkey and field list. `records` has the code for a `view`, a `conversion` and a `click`, and `confirmationPage`: the conversion for a page that opens after the win. A `null` view means the SDK records it by itself; `records` is `null` for `node`. For `browser`, `usage` already contains the view call, so do not add it twice. With `integrations` the code also sends results to PostHog, GA4 or both, and for PostHog the result has `integrations.posthog`, the extra setup code (see "Sending results to PostHog or GA4"). `warnings` is there when the public key or the control is missing: fix what it says, then get the code again before anyone uses it. In the code, `REPLACE_WITH_CURRENT_TEXT` stands for the text the site shows now, and `REPLACE_WITH_SELECTOR` for the element that shows it. **This is the only source of truth for SDK code in the plugin.** Do not invent or hand-write SDK snippets.
- `xaiku_check_connection(orgId, experimentId)` — `views` counts every view with a version the experiment has had, and `connected` is true once there is one, even from an earlier install. So `connected` alone never proves a new install works. `automatedViews` counts visits by AI agents and automated browsers, which are left out of `views`. If you open the page yourself in an automated browser, look for your visit in `automatedViews`, not in `views`: it shows the code runs, and you still need the test visit by a person. `traffic.state` `paused` means visitors to a live test see the original copy until `traffic.resumesAt`: never call that test healthy. Test mode still works. It only reads; it changes nothing.
- `xaiku_update_integration(orgId, experimentId, integration, confirmLive?, confirmNotConnected?)` — `integration` is an object with `method` and `status`. A field left out keeps its saved value. During setup send only the method (see Flow step 4 (only `method: "sdk"`)). Moving a live experiment to `testing` or `pending`, or switching its method, needs `confirmLive: true`.
- `xaiku_go_live(orgId, experimentId, confirmNotConnected?)` — flips integration to `live`. It is refused when xaiku has never heard from the site, because visitors would see only the control (see Flow step 8 (confirmNotConnected)). `xaiku_update_integration` with status `live` does the same. No refusal does not prove the new install works: an earlier install counts too.

## Flow

1. Ask which framework: `react`, `nextjs`, `browser`, or `node`.
2. Call `xaiku_create_public_key`, so the snippet carries a real key instead of the `your-public-key` placeholder. Then call `xaiku_get_sdk_snippet` for that framework, with `integrations` if the user wants results in PostHog or GA4 too. If it returns `warnings`, sort them out first. If the key is refused with `Only admins can create or change keys.`, stop and ask the user to have a workspace admin create it. Show the returned strings to the user — `install` first, then `provider` (React/Next only), then `usage`. `records` comes in step 3.
   - On Next.js only: tell the user, in one line, that the SDK sets the `xaiku_variants` cookie to keep each visitor on the version they saw. If their site has a cookie notice or consent banner, suggest they list it there (see "Cookies the SDK sets"). Do not decide for them whether it needs consent.
3. Ask where a **win** happens, in plain words: a click on this same page, or a later page (for example a sign-up confirmation) in the same browser.
   - On this same page, record it with `records.conversion` from the snippet, called where the win happens. Clicks recorded with `records.click` do not count as wins, so when a click is the win, record it with `records.conversion`.
   - On a later page in the same browser, use `records.confirmationPage` instead, and set up the SDK there too (mount `XaikuProvider`, or create the browser SDK); the visitor's version is remembered in that browser. Give it the site's own order or sign-up number as `goalId`, so a visitor who opens the page again is not counted twice. If the site has no such number on that page, ask the developer for one. Never make up a random one on the page: every visit would count.
   - `records.confirmationPage` needs `@xaiku/react` or `@xaiku/nextjs` 1.5.4, or `@xaiku/browser` 1.3.1, or newer. Older versions can lose the win, or the version the visitor saw.
   - If the win happens on another device or another site (for example a sign-in link opened on a phone), tell the user xaiku cannot credit it to a version yet. Do not build your own tracking for it.
4. Call `xaiku_get_integration` first. If the experiment is already live, do not change its status or its method: setting "testing" or "pending" takes it offline for visitors, and switching between the SDK and publishing by hand turns xaiku's automatic traffic and suggested winner on or off. If its saved method is already `"sdk"`, leave it as it is. If the user wants it offline, or wants to switch the method, say what changes in plain words, ask, and only then retry with `confirmLive: true`. Otherwise call `xaiku_update_integration` with only `method: "sdk"`. Leave the status out: the dashboard shows "testing" as "SDK connected" and hides the setup code. xaiku sets it by itself after the first visit.
5. If the site uses only `node`, do not call `xaiku_check_connection` at all: `@xaiku/node` sends no views, so the check can never show this install. Tell the user xaiku cannot measure this test unless the page also shows the copy with the browser, React or Next.js SDK, and offer to switch; never say it is connected, and stop here. For the other SDKs, call `xaiku_check_connection` now, before anyone visits the page, and note its `views`.
6. Ask for one controlled test visit, in a private window if they can. First give them the text of each version, so they can tell which one they see. They open the page, run `localStorage.setItem('xaiku_test', 'true')` in the browser console, and reload. On Next.js, reload twice: the server reads a cookie that the browser writes on the first reload. Test mode also serves experiments that are not live yet, and marks the events as test traffic. Ask them to tell you when it is done, whether the page showed one of the versions, and whether someone else, or another install of the SDK (an older build, a staging site), has sent test visits to this experiment since you noted `views`.
   - The control is one of the versions, so a page that looks unchanged can be right. To try for another version, they close every private window, open a new one and turn test mode on again: that counts as a new visitor.
   - To leave test mode in a normal window, they run `localStorage.removeItem('xaiku_test')` and reload (twice on Next.js). Until then their visits count as test visits, and they see versions that visitors do not.
7. Call `xaiku_check_connection` again and compare `views` with the number you noted. A rise is supporting evidence, not proof: `views` counts every install and every tester together.
   - Confirm the install only when all of these hold: `views` went up; the experiment is not live, so only test-mode visits get a version; the developer says the page showed one of the versions in test mode (the control counts); and no one else, and no other install of the SDK, sent test visits to this experiment since you noted `views`.
   - `views` did not go up: no person's view has arrived yet, whatever `connected` says. Ask them to check test mode and reload, then check again.
   - Anything else is inconclusive: someone else or another install sent test visits since you noted `views`, or nobody can say what the page showed. Say plainly that you cannot tell the new install apart, name what is missing, and offer to note `views` again and repeat the controlled test visit. When the experiment is already live, real visitors add views all the time, so the new install cannot be told apart this way at all: say so, and do not repeat the check. Do not recommend going live on an inconclusive check.
   - Never say the install is verified on `connected: true`, on earlier views, or on a rise alone.
8. When the install is confirmed, tell the user that going live also starts automatic traffic, unless they already chose, and ask if that is OK. For fixed shares, call `xaiku_set_automatic_traffic` with `enabled: false` first. If `traffic.state` is `paused`, say visitors will see the original copy until `traffic.resumesAt`. Then flip the experiment to `live` with `xaiku_go_live`. If it is already live, do not call `xaiku_go_live`. If the install is not confirmed and the user still wants to go live, say so plainly: until the code works on the site, visitors see only the control and no results come in. Let them decide. If xaiku refuses because the site isn't connected, ask the same, and only after a yes retry with `confirmNotConnected: true`.
9. Once the experiment is live, confirm only what you know:
   - The install is confirmed, and traffic is not `paused`: *"Live. Visitors now see your versions. Ask me how the test is doing in a few days."*
   - The install is not confirmed: *"The test is on in xaiku, but I can't confirm the code works on your site. Until it does, visitors see only the control."* Say what is still missing.
   - Traffic is `paused`: say visitors see the original copy, and until when.

   Add one line on automatic traffic: every version starts with an equal share, then xaiku sends more visitors to the copy that is doing better. Leave the line out if they chose fixed shares. The user can change it on the Integrate page's Traffic split card (`Automatic | By hand`); `reading-results` covers the rest.

## Developer handoff

Use this when you cannot open or edit the site's code (a chat app), or the user says a developer will do it. In a code project, the Flow above stays as it is.

1. Ask which framework the site uses: `react`, `nextjs`, `browser` or `node`. Offer "I don't know, my developer will choose". If they pick that, include `react`, `nextjs` and `browser`. Include `node` only if the user asks for it, and say first that xaiku cannot count views or results from it.
2. Ask where a **win** happens, in plain words: a click on this same page, or a later page (for example a sign-up confirmation) in the same browser. If the win happens on another device or another site, tell the user xaiku cannot credit it to a version yet.
3. Call `xaiku_create_public_key`, then `xaiku_get_sdk_snippet` for each framework you include. If one returns `warnings`, sort them out first.
4. Call `xaiku_get_integration` first. If the experiment is already live, do not change its status or its method: setting "testing" or "pending" takes it offline for visitors, and switching between the SDK and publishing by hand turns xaiku's automatic traffic and suggested winner on or off. If its saved method is already `"sdk"`, leave it as it is. If the user wants it offline, or wants to switch the method, say what changes in plain words, ask, and only then retry with `confirmLive: true`. Otherwise call `xaiku_update_integration` with only `method: "sdk"`. Leave the status out: the dashboard shows "testing" as "SDK connected" and hides the setup code. xaiku sets it by itself after the first visit.
5. If you included only `node`, do not call `xaiku_check_connection`, now or later: tell the user xaiku cannot measure it (see Flow step 5 (node)), leave the test visit and the report out of the message, and skip step 8. Otherwise call `xaiku_check_connection` now, before the user forwards anything, and note its `views`.
6. Write one message the user can forward, in this order:
   - What the test is, in one sentence.
   - The install line.
   - The provider and usage strings, exactly as returned, and what goes in each `REPLACE_WITH_…` spot, if there are any. If the user wants results in PostHog too, also the code in `integrations.posthog`.
   - What counts as a win, in the user's words, and the code that records it: `records.conversion` for a win on the same page. For a win on a later page, use `records.confirmationPage`, and say that the SDK must be set up there too, which version it needs (from Flow step 3 (win)) and that `goalId` is their own order or sign-up number.
   - On Next.js, the one line about the `xaiku_variants` cookie (from Flow step 2 (cookie)).
   - The text of each version. The control is one of the versions, so a page that looks unchanged can be right.
   - One controlled test visit, in a private window if they can: open the page, run `localStorage.setItem('xaiku_test', 'true')` in the browser console, and reload (twice on Next.js).
   - How to leave test mode in a normal window: run `localStorage.removeItem('xaiku_test')` and reload (twice on Next.js).
   - What to report back: which version the page showed, and whether someone else, or another install of the SDK (an older build, a staging site), has sent test visits to this experiment since the message was written.
   - "Tell me when it is on a page."
7. Say to the user, outside the forwardable block and in plain words, that the block is for their developer and they do not need to read it.
8. When the user says the developer is done, call `xaiku_check_connection` again and compare `views` with the number you noted. A rise is supporting evidence, not proof: `views` counts every install and every tester together.
   - Confirm the install only when all of these hold: `views` went up; the experiment is not live, so only test-mode visits get a version; the developer says the page showed one of the versions in test mode (the control counts); and no one else, and no other install of the SDK, sent test visits to this experiment since you noted `views`.
   - `views` did not go up: no person's view has arrived yet, whatever `connected` says. Write a short follow-up message for the developer, asking them to turn test mode on, reload the page and confirm the snippet is on it. Give it to the user to forward, and check again when they say it is done.
   - Anything else is inconclusive: someone else or another install sent test visits since you noted `views`, or nobody can say what the page showed. Say plainly that you cannot tell the new install apart, name what is missing, and offer to note `views` again and repeat the controlled test visit. When the experiment is already live, real visitors add views all the time, so the new install cannot be told apart this way at all: say so, and do not repeat the check. Do not recommend going live on an inconclusive check.
   - Never say the install is verified on `connected: true`, on earlier views, or on a rise alone.
   - When the install is confirmed, ask the user whether to go live, then follow Flow steps 8 and 9 (`xaiku_go_live`, automatic traffic).

Never ask the marketer to run a command or open a browser console.

## Red flags

| Thought | Reality |
|---|---|
| "I'll generate SDK code from memory" | No. Always call `xaiku_get_sdk_snippet`. It's the single source of truth and includes the right pkey, field list and tracking calls. |
| "The snippet from the tool looks off, I'll tweak it" | No. Follow its comments, fill in the `REPLACE_WITH_…` spots and fit it into the site's files, nothing more. If it looks wrong, tell the user and stop. |
| "I'm working in the user's repo, so I'll read the SDK's built files to work out how it works" | No. Use the snippet, with its `records`, and the calls named in "What each SDK records". If something the user needs isn't covered, tell them instead of building it. |
| "I'll also call `trackView` for each part" | No. One view per page load is what conversion rates divide by. Part views are only for the per-part charts, and the React `Text` already sends them. |
| "`views` went up, so the install works" | No. `views` counts every install and every tester. Confirm only on the full list in Flow step 7 (Confirm the install only when all of these hold); otherwise say it is inconclusive. |

## Next likely skill

`reading-results` (after real traffic arrives).
