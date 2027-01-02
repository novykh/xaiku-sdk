# @xaiku/agent-plugin

## 0.12.3

### Patch Changes

- 5f48aca: Your assistant knows that the plain website code warns about a selector that finds nothing, and that code copied before this change should be replaced.

## 0.12.2

### Patch Changes

- 1ba55af: The plugin's pages now say how to update it, when xaiku suggests a winner, that you can type your ad and email numbers or share a CSV, and that a site can also pass its results to its own PostHog or Google Analytics 4. ChatGPT now asks for your email address when you connect, so a company can control which accounts its people link.

## 0.12.1

### Patch Changes

- 71df8fe: Your assistant can explain why a weaker version still gets many visitors: automatic traffic now lowers its share step by step, so each version gets a fair chance.

## 0.12.0

### Minor Changes

- 88c82d7: Your assistant can now explain how two versions compare: what stays the same, what differs and what the test can teach. It gets the facts from xaiku before it says two versions are alike, and keeps them apart from its own reading of the copy.

## 0.11.0

### Minor Changes

- c3ef69a: Your assistant reads results the way the Analysis page does, and tells you what they mean.

  - It says whether a test is still too early, nearly there, won, or finished with no clear winner, how many views the slowest version still needs, and when a version does worse than your control.
  - When xaiku can't name a winner, you hear why. If traffic shares changed during the test, it shows the numbers and suggests a new experiment. If the numbers can't be right, it points at the tracking, and automatic traffic waits until they add up.
  - A version you add during a test is compared only from the day it joined, and your assistant explains that.
  - With automatic traffic on, xaiku suggests a winner at a 99% chance to be best, once every version has enough views. Your assistant explains when that is.
  - Limits for website and app text leave room for at least 15 more characters than your current text.
  - It warns you before a change that costs you something: moving shares by hand in a running test, or editing a version that already has results. A new version keeps the numbers clean.
  - It reads your ad and email reports with more care: decimals, date and number formats, overlapping dates, test sends and empty cells. It can also remove numbers you added, after asking.
  - After a winner is promoted, it reminds you to put that copy in your site's code before you stop the test.
  - Asking for more versions works the first time: it saves the new total, not only the number you asked for.
  - It knows that archived experiments can be restored, that each new website test needs a small code change, and which cookies to list on a Next.js site.
  - It stays out of the way when you edit copy that has nothing to do with xaiku.

## 0.10.0

### Minor Changes

- e8e37f9: Your assistant is clearer about going live, stopping a test and planning one.

  - It tells you when your site is not connected yet, so you know visitors see only the control. It says visitors see your versions only once the install is confirmed.
  - It can stop a live test, and says first what happens to your copy and your results.
  - If a test would take too long, it suggests a bigger lift, fewer versions or a longer run. Your rough guess for the current rate is enough to start.
  - Ads and emails come labelled Control, #1 and #2, so your numbers are easy to match later.
  - Your developer also learns how to leave test mode.
  - It suggests a 20% lift when you have none in mind, counts your rate the way your channel does, and knows a click only wins when recorded as a conversion.

  The Next.js README says when the provider needs `<Suspense>` around it: only with `cacheComponents` on, where the build fails without it.

## 0.9.0

### Minor Changes

- 56deec2: A sale or sign-up on a confirmation page is counted once. Your assistant now uses code that remembers each order or sign-up number, so a visitor who opens the page again is not counted twice.

## 0.8.0

### Minor Changes

- 9306ed1: Your assistant knows who is speaking in your copy, and where your test stands.

  - Copy can speak as "I", as "we", with your company's name, or with nobody named. "We" is now the default.
  - What your assistant says about the control, approvals, the forecast and the next step comes from xaiku each time. Your control is shown without approval, and a forecast is offered only when it can run.
  - Say "I like #2" to shortlist a version without putting it in the test.
  - A version keeps its number for good. An archived one is called "Archived #2", and the others stay as they are.

## 0.7.0

### Minor Changes

- ef74700: Your assistant now shows what xaiku knows about your copy, and what you can change.

  - Versions come with the full copy first, then the phrases and how they feel when that helps you choose. Each time you get a few example requests made from your own copy.
  - Say "more trust" or "less pushy" about a phrase and it adjusts just that phrase, like the More, Less and Different buttons in xaiku.
  - Make one change across all versions: find and replace, casing, clean up, your writing rules, or a line added at the start or end. You see before and after, and nothing changes until you say yes. It can also run the checks and use your saved snippets.
  - Your own text is saved together with its phrases and feelings, or not at all. Your assistant no longer saves its own drafts as versions.
  - Ask for something special in one batch, such as one version for each kind of customer, without it affecting later ones. You can also have chosen versions written again.
  - Buttons always get a length limit, and ads and posts get the platform's. You see the limits before the test is created, and get a link to it right after.
  - Suggestions show the new words and say in plain language why they help. Before, they could end on a vague question such as "Which angle do you want?".

  The Free plan now has 500 AI actions a month instead of 10 in total, and the guides say so.

## 0.6.0

### Minor Changes

- 3234356: Your assistant can now also set up sending results to your own Google Analytics 4, and asks for the SDK versions that fix the PostHog option.

## 0.5.0

### Minor Changes

- 80d4f12: xaiku now starts only when you name it or clearly ask to test or compare copy. Before, it could introduce itself in any chat, and start when you only asked for a headline or said a software test had failed. The plugin no longer has a startup hook, so ChatGPT has nothing to ask you to review. The README has the current ChatGPT steps.

## 0.4.0

### Minor Changes

- 291d5c3: Your assistant can now set up sending results to your own PostHog, and knows why the numbers there can differ from xaiku's.

## 0.3.2

### Patch Changes

- de5f06d: The startup guide now reaches Claude Code whole. It had grown past the 10,000 characters Claude Code passes on, so sessions got only a short preview. The table of failure messages stays in the `using-xaiku` skill. The startup hook also no longer needs `python3`, and the guide for configuring an experiment says how to clear a missing control or approval.

## 0.3.1

### Patch Changes

- 7700f12: Your assistant can now save the results of ads and emails you publish yourself.

  - Give it two numbers per version from your own tool, typed or in a CSV: delivered and unique clicks for an email, impressions and clicks (or conversions) for an ad.
  - It never estimates a number, and it asks before it replaces results you already saved.
  - It reads the results with you and says that the numbers are yours and when you added them.

- 7700f12: The guides now describe xaiku as it works today.

  - Writing rules can be saved for one experiment or for every experiment on a voice, and your assistant asks which. Adding a banned word or a brand name keeps the ones already there.
  - Sentence case is the default.
  - Your assistant offers to unapprove a version before editing it, and tells you what happens when you change, archive or unapprove the control.
  - It says when your tests are paused and when they resume, and never calls a winner from test visits.
  - It asks before automatic traffic starts, and explains when a workspace admin has to create the API key.
  - When you save your own text with a banned word in it, your assistant tells you.

- 7700f12: The guides now show how to keep the visitor id cookie in Next.js. It is on the response that `xaikuMiddleware` returns, so return that response from your proxy, or copy its cookies onto your own. If you call `xaikuMiddleware` and ignore the result, the cookie is lost.

## 0.3.0

### Minor Changes

- bcd0d00: New guide: `reading-ai-reads`. Your assistant can now run AI reads and tell you what AI models take away from your copy before you launch.

  Ask "how will AI describe my headline?" or "will ChatGPT get my price right?". The assistant calls the new `xaiku_machine_read_variants` tool. A few AI models each read a version several times, and another model checks each answer against each phrase of your copy. You hear which phrases were misstated, with the model's own words, which phrases most reads left out, and which misreadings show up in more than one version or in the control too.

  What the assistant will and won't say:

  - It reports counts as they are, like "2 of 10 reads" when a version got 10. Never a score, a percentage, a rank or "AI visibility". No version "wins" on AI reads.
  - It says what the reads can't tell you. The models see only the copy, not your page. They are API models, not the assistant apps. A run is a small sample of reads. The checker is a model too, and it checks against your copy, not against facts.
  - It keeps AI reads apart from the forecast and from real results. The forecast is a prediction. AI reads are what models said back. Real traffic shows what people did.
  - It never suggests different copy for AI visitors.

  Good to know:

  - AI reads cover the control and the approved versions, up to 5 in one run.
  - A run counts as one AI action and replaces the whole saved run, also for versions it did not read this time.
  - When a version was edited after the saved run, the assistant says so and offers to read again before quoting old counts.
  - AI reads come with the Starter plan.

  `using-xaiku` routes to the new guide. `reading-the-forecast`, `editing-phrases` and `going-live` point to it. The package now holds 16 guides.

### Patch Changes

- 3aeb23d: The visitor id cookie that `xaikuMiddleware` sets (`__xaiku__guid__`) now lasts 365 days after the last visit. Before, it ended when the browser closed, so a returning visitor could count as someone new.

  If your cookie notice lists this cookie, update its lifetime. The `integrating-the-sdk` guide lists the new one.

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
