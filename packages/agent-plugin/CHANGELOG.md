# @xaiku/agent-plugin

## 0.2.2

### Patch Changes

- 6e9b9fd: Your assistant now says a version is leading until your sample plan is met and the lead is statistically significant. Only then does it call a winner, the same as the dashboard.

## 0.2.1

### Patch Changes

- 7218889: The assistant guides say what to do when a plan has no forecasts, the plugin README covers Codex, and the package READMEs only show what the packages export.

## 0.2.0

### Minor Changes

- 4de98d3: The guides now read the same in Claude Code, the Claude app and ChatGPT. Sign-in is described without naming an app, every description fits in 200 characters, and `using-xaiku` carries its own first-message rules so apps without a session hook get them. `integrating-the-sdk` gives a marketer one message to forward to a developer when there is no code project. On a plan limit the guides explain the limit and offer to archive a named experiment, and no longer suggest an upgrade. `pnpm build:packages` builds a Claude package and a ChatGPT package from the one `skills` folder.

## 0.1.1

### Patch Changes

- aaed87e: The SDK measures time on page, scroll depth and load time for each experiment by itself, once the experiment's view is recorded, and sends them when the page is hidden, or when the SDK is shut down first. Events are sent in requests of at most 100 events and within the size a beacon or the server accepts, and tracking calls made after `destroy()` do nothing. Time on page counts only the time the page is on screen: a visitor who switches tabs and comes back adds to the same visit (events marked `continued: true`), time in a background tab is not counted, and is not changed by a correction of the device clock. The SDK listens for `pagehide` and no longer for `unload`, so pages stay in the back/forward cache, and a failed request no longer shows as an unhandled rejection on the site. Time on page and load time are now sent in seconds, as xaiku reads them, and a page that cannot scroll reports a scroll depth of 100. Set `skipPageMeasures: true` to turn it off. A site that already calls `trackDwellTime`, `trackScrollDepth` or `trackPerformanceMetrics` should remove those calls, or set `skipPageMeasures: true`, so the values are not sent twice. `integrating-the-sdk` says what is measured and that it sets no cookie.
- b196e99: `reading-results` knows that every plan gets the suggested winner, so a Free workspace can promote it too. The chance to be best, the risk and the log of share changes stay on paid plans.
- 675706d: `reading-results` passes the suggested winner it showed the user as `winnerId` to `xaiku_promote_winner`, and reads the results again when the promote is refused because the winner changed. The skills point to the Integrate page's Traffic split switch (`Automatic | By hand`) for turning automatic traffic on or off.

## 0.1.0

### Minor Changes

- c869fbd: First release. A Claude Code plugin that connects Claude to the xaiku MCP server and adds 15 skills for the whole experiment flow: connecting and selecting an organization, creating and configuring an experiment, managing voices, setting writing rules, generating variants, editing phrases, reading the forecast, integrating the SDK or publishing by hand, going live, reading results and iterating.

### Patch Changes

- b071dcb: Skills know automatic traffic and the two new tools. `reading-results` reads `automaticTraffic` from `xaiku_get_analytics` (each version's share of traffic, and on paid plans the chance to be best, the risk if picked, the suggested winner and the log of share changes), explains that `winner` and `significance` are left out while it is on, and promotes the suggested winner with `xaiku_promote_winner` only after the user agrees. `generating-variants` says `xaiku_set_variant_weight` is refused while automatic traffic is on and how to turn it off with `xaiku_set_automatic_traffic`. `integrating-the-sdk` tells the user about it at launch, `iterating-on-an-experiment` routes "just use the winner" to promoting, and `using-xaiku` explains the two new refusal messages.
- 248589b: `integrating-the-sdk` says what each SDK records: React and Next.js record the view automatically and use `useTrackConversion`; the browser SDK records the view inside `experiments:fetched` and uses `trackConversion`; Node records neither. It names the minimum SDK versions that count views correctly.
- 9f1f128: The `xaiku_variants` cookie is written only when the new `variantsCookie` option is set, which the Next.js server provider does. React and Browser sites no longer get the cookie; they keep the visitor's variant in the browser's storage as before. `integrating-the-sdk` says the cookie is set by the Next.js SDK only.
- c863fe8: `integrating-the-sdk` lists the cookies the SDK sets (`xaiku_variants`, `__xaiku__guid__` and `xaiku_test`), what each is for and how long it lasts, and tells the user about `xaiku_variants` when it adds the SDK, so they can list it in their cookie notice.
- b4e7f54: Skills match what the xaiku tools do today. A new `setting-writing-rules` skill covers casing, "we" or "I", the 7 style switches, banned words and exact spellings, all saved on the voice. `managing-voices` lists the 7 real style switches. `creating-an-experiment` lists every field, explains that `statics` means words every version must include, and asks one question at a time, like xaiku's own chat. Generating and editing route whole-version style fixes to field rewrites or fresh generation. Readiness codes and forecast estimates are explained. `integrating-the-sdk` gives the test-mode console line and asks where a conversion happens.
