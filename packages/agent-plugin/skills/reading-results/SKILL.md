---
name: reading-results
description: 'Use when the user asks how a live copy test is doing, who is winning, if it is significant, about traffic shares or the trend, or says "promote the winner". Not for software tests.'
---

# reading-results

## Preconditions

- Some events have been collected, from a live test or from test mode, or the user added results for a test they published by hand.

## Tools

- `xaiku_get_analytics(orgId, experimentId, from?, to?, dataset?)` — returns `{ dataset, range, running, promoted, perVariant, noComparison, leading, verdict, winner, significance, notes, projectedImpact, daily, parts, automaticTraffic, notIncluded, notCollecting, automatedVisits, addedResults, traffic }`. Some fields depend on the plan (see Plan-dependent fields), and `leading`, `verdict`, `winner`, `significance`, `notes` and `projectedImpact` are left out while automatic traffic is on. Leave `from` and `to` (UTC days, `YYYY-MM-DD`) out unless the user asks about certain dates: they change the counts and the trend, never the verdict.

What the fields hold:

- `dataset`: which visits the numbers count, `live` or `test` (test mode). The verdict and `automaticTraffic` always read live ones. `range` is the days counted, `null` for totals without dates.
- `running`: `{ state, since }`. `state` is `live`, `stopped` (it has live results and is not live now) or `not_live`.
- `promoted`: the winner that was promoted and is the one version left, or `null`.
- `perVariant[i]`: `{ variantId, label, control, approved, archived, impressions, conversions, conversionRate, deltaVsControl, comparedSince?, timeOnPage, loadTime, scrollDepth }`. `deltaVsControl` is a ratio, and `null` while there is nothing to compare. While automatic traffic is on it compares the versions day by day, because shares move, so it can disagree with `conversionRate`: go by `deltaVsControl`, and don't work out a difference from the rates yourself. Times are in seconds, scroll depth in percent.
- `noComparison`: `{ code, variantIds? }`, on every plan, only when the versions can't be compared.
- `leading`: `{ variantId, conversionRate, relativeLift }` or `null`: a version clearly ahead of Control so far. It is not a winner. `relativeLift` is `null` when Control has no conversions yet.
- `verdict`: `{ status, leader, aheadPercent, plan, reasons }`, see "The verdict". `plan` is `null` without a sample plan. It has `progress` (0 to 1), `neededPerVersion`, `totalNeeded`, `collected`, `slowest` (the version with the fewest views, `{ variantId, views, since? }`) and `remainingWeeks`.
- `winner`: `{ variantId, conversionRate, relativeLift }`, only when `verdict.status` is `winner`, otherwise `null`.
- `significance[i]`: one row per approved version compared with Control: `{ variantId, pValue, adjustedPValue, effectSize, conversionRateCI: { lowerBound, upperBound }, significant }`. Read `adjustedPValue`, not `pValue`: it allows for testing several versions at once, and `significant` means it is 0.05 or less. To the user it is how sure we are: below 0.05, the difference is unlikely to be luck. `conversionRateCI` is where that version's own rate most likely sits, not the lift.
- `daily[i]`: `{ date, variantId, impressions, conversions, runningConversionRate }`, one row per UTC day and version. The Analysis page opens on the last 30 days in the user's own time zone, while this tool counts all time unless you give dates, so the totals can differ. Say so if the user compares them.
- `parts[i]`: `{ id, name, impressions, conversions }`, one row per part of the copy, all versions together.
- `projectedImpact`: what the winner would add per week at the planned traffic, or `null`: `{ weeklyTraffic, controlConversions, winnerConversions, extraConversions }`.
- `automaticTraffic`: `{ on, variants, suggestedWinnerId, waitingFor }`. `waitingFor` lists what is missing for a winner: `chance_too_low` (no version has a 99% chance to be best yet) or `needs_more_views` (`{ variantId, views, needed }`). Say it in plain words. Each row has `variantId` and `share` in percent. Paid plans add `log`, the share changes, and while it is on also `chanceToBeBest` (0 to 1) and `riskIfPicked` (the conversion rate given up by picking it, as a fraction).
- `notCollecting[i]`: `{ code, impressions }`, data the site does not send. `automatedVisits`: crawlers and AI agents, kept out of all other numbers.
- `addedResults`: `{ updatedAt, period }`, only when the user added the numbers from their own ad or email tool.
- `traffic`: this month's use on a plan with a monthly limit, `null` without one: `{ state, count, limit, resumesAt }`. `state` is `within`, `near`, `grace` (over the limit, still served) or `paused`.
- `notIncluded[i]`: `{ fields, availableFrom }`, what the plan leaves out and the plan that adds it.

Other tools:

- `xaiku_promote_winner(orgId, experimentId, winnerId, confirmLive?)` — promotes the suggested winner. Returns `{ winnerId, archived, approved, test }`: `archived` has the ids it archived, and `approved` is `true` when the winner was approved as part of it.
- `xaiku_set_automatic_traffic(orgId, experimentId, enabled, confirmNoWinner?)` — turns automatic traffic on or off. Returns `{ experimentId, automaticTraffic }`.
- `xaiku_list_events(orgId, experimentId, test?, from?, to?, limit?)` — the raw rows, newest first, live ones unless `test: true`. Returns `{ dataset, events, more, notIncluded }`; `more: true` means older rows were left out, so never add them up. You rarely need it: the results above are already added up.
- `xaiku_get_readiness(orgId, experimentId)` — says what is missing when there is no sample plan.

**Never fabricate a confidence figure** (such as "95% sure"). `chanceToBeBest` is not one either: call it the chance to be best.

## Plan-dependent fields

| Plan | `daily`, `parts`, time on page, load time, scroll depth | `verdict`, `winner`, `notes` | `significance` | `projectedImpact` |
|---|---|---|---|---|
| Free | absent | absent | absent | absent |
| Starter, Team | present | present | `{ variantId, significant }` only | absent |
| Pro, Team Pro | present | present | full rows | present |

Every plan has `leading`, each version's `share` and `suggestedWinnerId`, so a Free workspace can promote its suggested winner too. `chanceToBeBest`, `riskIfPicked`, `log` and the rows of `xaiku_list_events` need a paid plan.

- A field listed in `notIncluded` is left out by the plan. It is not missing data and not an error, so don't say "no data yet" for it.
- Work with what is there, and say once, plainly, that the left-out detail is not part of the current plan. Do not bring up plans unprompted beyond that.
- When the user asks for something a left-out field would answer, say it is not in their plan, name the plan in `availableFrom` that includes it, and say plans are shown in the xaiku dashboard. Once is enough. No link, no urging.
- Don't work out a left-out value (how sure we are, a winner, a trend) yourself.

## Flow

1. If you do not know the experiment id, call `xaiku_list_experiments(orgId)`. If one fits, use it. If several, ask the user which by name.
2. Call `xaiku_get_analytics` and look at these first:
   - `addedResults` is there: follow "When the user added the numbers". The `paused` rule below does not apply.
   - `traffic.state` is `paused`: lead with it. *"Your tests are paused: the workspace reached its monthly limit, so visitors see the original copy until 1 January."* Take the date from `resumesAt`, and don't call the test healthy.
   - `dataset` is `test`: these are test visits, not real visitors. Show the counts and stop there. They say nothing about who is ahead.
   - `noComparison` is there, on every plan: no version is ahead and none won. Say why first, from the row of its `code` in "The verdict". Then show the counts without "vs Control" or the chance to be best: xaiku leaves those out here, and it is not a plan limit.
   - `running.state` is `stopped`: say the test is not running now and these are its results so far.
   - `promoted` is set: the test is over. Say which version won and that every visitor of the live test sees it. Don't look for a new winner. The next step is a follow-up (`iterating-on-an-experiment`), or putting the winner in the site's own code before stopping (`going-live`).
   - Only one version is left without a promotion: visitors all see the same copy, so nothing new can be compared. Show the results up to then and offer a follow-up.
3. If `automaticTraffic.on` is true, follow "When automatic traffic is on" and then go to step 6.
4. Show a table with the labels the tool returns (Control, #1, #2). Take the last two columns from `significance`, and drop each one the plan leaves out:

```
| Version | Impressions | Conversions | Rate | vs Control | How sure (below 0.05 counts) | Reliable |
|---|---|---|---|---|---|---|
| Control | 1,204 | 58 | 4.8% | — | — | — |
| #1 | 1,198 | 72 | 6.0% | +25% | 0.21 | not yet |
```

5. Say where the test stands ("The verdict"), then anything from "Problems and notes" that changes how to read it.
6. Show the trend (see Charts), and link to the Analysis page for the rest: `https://xaiku.com/dashboard/{slug}/experiments/{experimentId}/analysis`. `{slug}` is the workspace's `slug` from `xaiku_list_orgs` (`personal` for the personal workspace), not its id.

## The verdict

`verdict.status` says where a test with fixed shares stands. It covers all live results, the same as the Analysis page.

| Status | What to tell the user |
|---|---|
| `no_control` | There is no version to compare against. Offer to set a control (`generating-variants`). |
| `waiting` | There are no numbers to compare yet. If `reasons` or `notCollecting` has something, that is why. |
| `no_plan` | Who is ahead so far, and that xaiku needs a metric, today's rate and the smallest lift that matters before it can name a winner. Offer to set them (`configuring-the-experiment`). |
| `too_early` | The test is not finished, so who is ahead can still change. Say how far it is: *"#1 is ahead by 25% so far, but it's early: the slowest version has 1,198 of the 4,000 views each one needs. About 3 weeks to go."* |
| `getting_close` | Nearly there: at least 80% of the planned views are in. Say who is ahead, and that a little more data settles it. |
| `winner` | *"#1 wins: it converts 25% better than Control, and that is unlikely to be luck."* To keep it, see "Keeping the winner with shares by hand". |
| `no_clear_winner` | The test is finished: the planned data is in and no version reliably beats Control. That is a real answer: the versions do about as well, or the gain is smaller than the test was planned to spot. More data rarely changes it. Keep Control and try a bolder idea (`iterating-on-an-experiment`). |
| `shares_changed` | xaiku can't name a winner: the traffic shares changed during the test, so the versions were seen in different proportions at different times and comparing them isn't fair. Show the numbers and say this. A new experiment gives a fresh test, with shares left alone. |
| `more_conversions_than_views` | The versions in `variantIds` have more conversions than views, which can't be right, so nothing can be compared. The site has to record every view, and each conversion once: have the developer check that (`integrating-the-sdk`). |

- Name the version from `leader.label` and the lead from `aheadPercent`. At 0 or below, no version is ahead of Control. When it is `null`, Control has no conversions: say *"#1 has 12 conversions and Control has none yet"* and no percentage.
- `plan.slowest`, `plan.neededPerVersion` and `plan.remainingWeeks` give the progress. `remainingWeeks` rests on the user's own traffic estimate, so say "about". When it is `null`, give no time.
- A version can also be reliably worse than Control. Once the plan is complete (`no_clear_winner` or `winner`), a row with `significant: true` and `deltaVsControl` below 0 means that: *"#2 does worse than Control, and that is unlikely to be luck."* Suggest leaving it behind. If it is the only approved version of a live test, archiving it is refused: approve the control first, or stop the test. Before that, a `significant` row can still flip, so don't lean on it.
- On Free there is no verdict. If `leading` is set, say *"#1 is ahead, 25% better than Control so far"*, and if it is `null`, that no version is clearly ahead. Don't say whether it is reliable.

## Problems and notes

`verdict.reasons`, `notes` and `notCollecting` say why the numbers need care. Pick the ones that matter and put them in plain words.

| Code | What it means and what to do |
|---|---|
| `control_has_no_conversions` | Control has views and no conversion, so there is no percentage to compare with. Early on that can be chance. Later, check that conversions are recorded for Control too. |
| `shared_time` | A version was added later, or was off for a while. Its `text` says it; see below. |
| `sample_imbalance` | A version gets more or less traffic than its share, by more than chance explains. Check the setup on the site. |
| `multiple_leaders` | Two versions are too close to tell apart (`points` between them). |
| `trend_reversal` | One version led at first (`from`), then another (`to`) overtook it. The result may still move. |
| `noConversions` | People see the test and nobody converts. If they do convert, the site is not telling xaiku: check the code that records a win. |
| `noPageMeasures` | Time on page, load time and scroll depth don't arrive: the site runs an older SDK or has them turned off. The result is not affected. |

**A version added during the test** is compared with Control only on the time both were shown. `comparedSince` is the first day of that, because rates move from week to week and older days would not be a fair match. The totals stay whole, so the difference doesn't follow from them. Say so when you show it: *"#3 joined on 12 December, so it's compared only with Control's results since then."*

## When the user added the numbers

For ads and emails published by hand, xaiku records nothing. `addedResults` means every number comes from what the user typed or from their file (`publishing-manually`, "Adding results").

1. Say where the numbers come from and how old they are: *"These are the numbers you added on 12 December."* Take the date from `updatedAt`. If the test is still running, ask for the total so far before you conclude anything.
2. Read the table and the verdict as in the Flow. Name the columns after what the user brought, such as Delivered and Clicks. `remainingWeeks` is always `null` here and you have no estimate to give: say how many more views the slowest version needs, not when that will be.
3. Show a trend only when `period` is `day`, `week` or `month`, with one point per period. When `period` is `null` they are totals: there is no trend, and that is not missing data or a plan limit.
4. Automatic traffic does not apply. xaiku moves no traffic, there is no suggested winner and `xaiku_promote_winner` is refused. `share` is the split saved in xaiku, not what the ad or email tool delivered, so do not report it. When a version wins, the user sends or runs it in their own tool.
5. Never say the numbers are "people only" or that bots are left out. xaiku cannot tell people from machines there, and the other tool counts in its own way.
6. If `traffic.state` is `paused`, that does not touch these results. Added numbers never count toward the monthly limit.
7. `xaiku_list_events` does not list them.

If the experiment was published by hand (`xaiku_get_integration` says `manual`) and there is no `addedResults`, do not say to keep it running. Offer to add their numbers (`publishing-manually`, "Adding results").

## When automatic traffic is on

It is on by default for every experiment served through the SDK. xaiku moves traffic toward the copy that is doing better, at most once an hour. Because traffic follows the results, the fields for fixed shares are left out. That is not a plan limit and not missing data.

1. Show the table with the share and, when the rows carry them, the chance to be best and the risk:

```
| Version | Impressions | Conversions | Rate | Share of traffic | Chance to be best | Risk if picked |
|---|---|---|---|---|---|---|
| Control | 3,612 | 175 | 4.8% | 10% | 0.4% | 1.2 pts |
| #1 | 12,930 | 782 | 6.0% | 90% | 99.6% | under 0.01 pts |
```

2. If `suggestedWinnerId` is set, say *"#1 looks like the winner: 99.6% chance to be best"*, without the chance when the rows don't carry it, and offer to promote it.
3. If it is `null`, there is no clear winner yet. When the rows carry `chanceToBeBest`, name the version with the highest one as ahead. xaiku suggests a winner once one version has a 99% chance to be best and every version has at least a quarter of the views the test plan asks of each one, and never fewer than 100. Without a plan, 100 views each are enough. Traffic starts moving earlier, at 100 views, so the biggest share alone doesn't make a winner.
   If a version was added later, automatic traffic compares only the results since all versions were running together. Say so when the totals seem to point elsewhere.
4. If the user asks why traffic moved, read `log`: *"Yesterday xaiku moved #1 from 50% to 70% of traffic."* If they ask why a weaker version still gets many visitors, say its share goes down step by step, so an unlucky start doesn't sink it. It reaches its lowest share (2%, or 10% for the control) once it had enough views for about 200 conversions at the test's average rate.
5. While a shown version has more conversions than views (`noComparison`), xaiku leaves the shares as they are and suggests no winner. It carries on by itself once the numbers add up.

### Promoting the winner

Promoting gives the suggested winner all the traffic and archives every other version being served.

1. Say what will happen: name the versions that will be archived, and say they can be restored later (`xaiku_archive_variant` with `archived: false`) but need approving again, except the control, which visitors see again at once.
2. After they agree, call `xaiku_promote_winner` with `winnerId` set to the `suggestedWinnerId` you showed them, and `confirmLive: true`.
3. Confirm from the result. If `approved` is `true`, say the winner was approved as part of it. The test is over now: keep it live, or put the winner in the site's own code before stopping it.

It is refused when:

- there is no suggested winner. Say so; do not pick one yourself.
- new results changed the suggested winner. Read the results again, show the new numbers, and ask again.
- a version has more conversions than views. Fix the tracking first.
- the experiment is not live, for example after a stop: promoting is refused until it is live again. Offer to go live first (`going-live`).

### Keeping the winner with shares by hand

While shares are set by hand, promoting is refused, also when `winner` names a version. To keep one version on the site, name the others and offer to archive them, then after a yes call `xaiku_archive_variant` for each with `confirmLive: true` on a live test. For ads and emails, the user runs the winner in their own tool.

### Setting shares by hand

`xaiku_set_variant_weight` is refused while automatic traffic is on. If the user wants fixed shares, tell them the cost before you change anything: once shares have moved in a test that has results, xaiku can no longer name a winner for it, because comparing the versions wouldn't be fair. That goes for shares changed by hand and for turning automatic traffic off after it has moved them. If they haven't moved yet, turning it off costs nothing. Fixed shares work best when set before launch.

If they still want it, call `xaiku_set_automatic_traffic` with `enabled: false`; every version keeps its current share. When a change would cost the winner, both tools refuse it: pass `confirmNoWinner: true` once the user has agreed to that. Ask before turning it back on too: that replaces the shares they set. Weights are relative: a version's share is its weight divided by the sum of the weights of all versions shown, and the default is 5. So 20 beside two 5s is 67%, not 20%. Check the returned `shares` and tell the user those. The user can also do it on the experiment's Integrate page: the Traffic split card has an `Automatic | By hand` switch. A Manual publish experiment is always set by hand, and has no switch.

## When PostHog or GA4 shows something else

A site can send its xaiku views and conversions to its own PostHog or Google Analytics 4 (GA4) too. If the user compares the two:

- **The winner comes from xaiku.** Automatic traffic sends more visitors to the better copy, and statistics in other tools usually assume a fixed split. To judge a test there, the user should keep fixed shares ("By hand" on the Integrate page's Traffic split card) from the start of the test. Never switch it without asking.
- **The counts will not match exactly.** Each tool filters automated visits its own way, ad blockers can stop either one, and visitors who have not agreed to tracking may be missing there.
- **Match versions by the end of the id,** the `9f3a1c` in `#2 (9f3a1c)`. The name in front changes when a version becomes the control, stops being it, or is archived. The end of the id never does.

Unless a tool for it is connected, you cannot read their PostHog or GA4. Ask for the numbers, and never guess them.

## Charts

When the host can draw charts, make a line chart from `daily`: one line per version, x = `date`, y = `runningConversionRate`. That is the rate of everything up to that day, as on the Analysis page, so it settles as data comes in instead of jumping from day to day. Don't smooth it, fill missing days or extend it. When the host shows markdown only, use a table. If `daily` is empty, say there is no trend data yet. If it is absent, the plan leaves it out: do not build a trend from `xaiku_list_events` instead.

## What the Analysis page shows

Use these names when you point the user there. For numbers the user added, the parts, page measures, Deep Dive and Statistical Validation don't apply.

| Plan | On the page |
|---|---|
| Free | "Performance by version", "Conversion rate by version", who is ahead, and with automatic traffic "Traffic shares" |
| Starter, Team | also the verdict with "Data collected", "Summary by version", "Trends" ("Performance over time", "Part performance", "Conversion rate over time") and "Deep Dive" ("Field Performance Matrix", "Content Flow Analysis"). With automatic traffic, "Share changes" instead of the verdict |
| Pro, Team Pro | with fixed shares also "How sure we are", "Projected Impact" once there is a winner, and "Statistical Validation" ("A/B Metrics Comparison", "Metric Uplift Comparison") |

## Red flags

| Thought | Reality |
|---|---|
| "The version in `leading` or `verdict.leader` won" | Being ahead is not winning. Only `winner` or `suggestedWinnerId` names one. |
| "`winner` is missing, so nobody is ahead" | Check `automaticTraffic.on`, then `noComparison` and `notIncluded`. |
| "I'll work out who won from the raw numbers" | xaiku does that, or says why it can't. |
| "It won because of the new headline" | Only if the headline was all that differed. When several parts differ, the result shows which version won, not which change caused it. Check `comparisons` first (`editing-phrases`, "Comparing versions"). |

## Next likely skill

`iterating-on-an-experiment` (if the user wants to push further) or return to orchestrator idle.
