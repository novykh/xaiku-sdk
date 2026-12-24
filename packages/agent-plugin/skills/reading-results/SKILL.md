---
name: reading-results
description: 'Use when an experiment is live and the user asks "how''s my test doing", "who''s winning", "is it significant", about traffic shares or the trend, or says "promote the winner".'
---

# reading-results

## Preconditions

- Some events have been collected, from a live test or from test mode.

## Tools

- `xaiku_get_analytics(orgId, experimentId)` — returns `{ dataset, perVariant, automaticTraffic, leading, winner, significance, daily, notIncluded, traffic }`. `leading`, `winner` and `significance` are present only while automatic traffic is off. `winner`, `significance`, `daily` and the details inside `automaticTraffic` depend on the workspace plan (see Plan-dependent fields):
  - `dataset`: which visits the numbers count, `live` or `test` (test mode). `automaticTraffic` always counts live visits.
  - `traffic`: this month's use on a plan with a monthly limit, `null` without one: `{ state, count, limit, resumesAt }`. `state` is `within`, `near`, `grace` (over the limit, still served) or `paused`.
  - `perVariant[i]`: `{ variantId, control, approved, impressions, conversions, conversionRate, deltaVsControl }`.
  - `automaticTraffic`: `{ on, variants }`, on every plan. `variants[i]` is `{ variantId, share }`, where `share` is that version's percent of traffic, plus `suggestedWinnerId` (a variant id or `null`). Paid plans add `chanceToBeBest` (0 to 1) and `riskIfPicked` (the conversion rate you would expect to give up by picking it, as a fraction) to each row, and `log`. A `log` entry is `{ at, changes: [{ variantId, from, to }] }` with shares in percent, or `{ at, promoted }` with the promoted variant id.
  - `leading`: `{ variantId, conversionRate, relativeLift }` or `null`. The version ahead of control so far, with enough impressions and enough lift to mention. It is not a winner.
  - `winner`: the same shape or `null`. Set only when the experiment's sample plan is met and the lead over control is statistically significant, the same rule as the dashboard. Without a sample plan it is always `null`.
  - `significance[i]`: one row per approved variant compared with control — `{ variantId, pValue, adjustedPValue, effectSize, conversionRateCI: { lowerBound, upperBound }, significant }`. `adjustedPValue` is Bonferroni-corrected, `significant` is `adjustedPValue <= 0.05`, `conversionRateCI` is the 95% interval of that variant's own conversion rate (not of the lift). Empty when there is no control or no data to compare. On some plans a row is only `{ variantId, significant }`.
  - `daily[i]`: `{ date, variantId, impressions, conversions }`, one row per UTC day and variant, ordered by day.
  - `notIncluded[i]`: `{ fields, availableFrom }` — fields the workspace plan leaves out and the name of the plan that adds them. Empty when nothing is left out.
- `xaiku_promote_winner(orgId, experimentId, winnerId, confirmLive?)` — promotes the suggested winner. `winnerId` is the `automaticTraffic.suggestedWinnerId` you showed the user. Returns `{ winnerId, archived, approved }`: the ids it archived, and `approved: true` when the winner was not approved before and is now.
- `xaiku_set_automatic_traffic(orgId, experimentId, enabled)` — turns automatic traffic on or off for one experiment. Returns `{ experimentId, automaticTraffic }`.
- `xaiku_get_readiness(orgId, experimentId)` — optional; provides `stats.requiredSamplePerVariant` and `stats.estimatedWeeks` so you can tell the user how much more data they need.

## What the analytics payload does NOT include

- Sankey, heatmap, radar.
- Per-field breakdowns.

**Never fabricate a confidence figure** (e.g., "winning at 95% confidence"). Report significance only from the `significance` rows. A variant with no row has no significance result — say so. `chanceToBeBest` is not a confidence level or a significance result: report it as "chance to be best", as given.

## Plan-dependent fields

The payload mirrors what the workspace sees in the dashboard:

| Plan | `daily` | `winner` | `significance` |
|---|---|---|---|
| Free | absent | absent | absent |
| Starter, Team | present | present | `{ variantId, significant }` only |
| Pro, Team Pro | present | present | full rows |

`leading` is present on every plan.

The details inside `automaticTraffic` (`chanceToBeBest`, `riskIfPicked`, `log`) are absent on Free and present on every paid plan. `on`, each version's `share` and `suggestedWinnerId` are present on every plan, so a Free workspace can also promote its suggested winner.

`xaiku_list_events` follows the same rule as `daily`: its `events` rows are absent on Free and present on every paid plan.

- A field listed in `notIncluded` is left out by the plan. It is not missing data and not an error. Do not say "no data yet" for it.
- Work with what is there, and say once, plainly, that the left-out detail is not part of the current plan. Do not bring up plans unprompted beyond that.
- When the user asks for something a field in `notIncluded` would answer, say it is not in their plan, name the plan in `availableFrom` that includes it, and say plans are shown in the xaiku dashboard. Say it once for each thing they ask for. No link, no urging.
- Never compute, estimate or guess a left-out value (a p-value, an interval, "significant", a trend) from `perVariant` or from raw events.

## Flow

1. If you do not know the experiment id, call `xaiku_list_experiments(orgId)`. If one fits, use it. If several, ask the user which by name.
2. Call `xaiku_get_analytics`. Before anything else, check two fields:
   - `traffic.state` is `paused`: lead with it. *"Your tests are paused: the workspace reached its monthly limit, so visitors see the original copy until 1 January."* Take the date from `resumesAt`. Never call the test healthy or say to keep it running.
   - `dataset` is `test`: say these are test visits, not real visitors. Show only the counts and stop there. Never call any version leading or a winner, whatever `leading`, `winner` or `significance` say.

   For the raw event rows, `xaiku_list_events(orgId, experimentId)` is also available. It returns `{ events, notIncluded }`; on the Free plan `events` is absent. If `automaticTraffic.on` is true, skip steps 3 to 6 and follow "When automatic traffic is on", then continue with step 7.
3. Render a table, using `perVariant[i].deltaVsControl` directly (already computed as a ratio; format as a % with sign). Take the p-value from the matching `significance` row. Drop the "Adjusted p" column when the rows carry no `adjustedPValue`, and the "Significant" column too when `significance` is absent:

```
| Variant | Imps | Conv | Rate | Δ vs control | Adjusted p | Significant |
| v0 (control) | 1,204 | 58 | 4.8% | — | — | — |
| v1 | 1,198 | 72 | 6.0% | +25% | 0.21 | no |
```

4. If `winner` is non-null, add a single-line card: *"🏆 v1 beats control — +25% on 1,198 impressions, statistically significant (adjusted p = 0.01)."* Leave the p-value out when the row has none.
5. If `winner` is `null` or absent and `leading` is non-null, say that version is leading, never that it won. When its `significance` row says `significant: false`, add that: *"v1 is leading — +25% vs control, not yet statistically significant (adjusted p = 0.21)."* When the row says `significant: true`, say the lead is significant but the planned sample is not in yet, or that there is no sample plan to call it by (`xaiku_get_readiness` tells which).
   If `significance` is absent (see `notIncluded`), say only that it is leading: *"v1 is leading — +25% vs control on 1,198 impressions."* Do not say whether it is significant.
6. If `leading` is `null` too, say no version is clearly ahead yet. Optionally call `xaiku_get_readiness` to get `stats.requiredSamplePerVariant` and compare to current impressions — then tell the user *"You're at 1,198 of ~4,000 impressions needed. Give it another week."* If readiness data is missing, just say *"Not enough data yet — keep it running."* Do not invent an ETA from weekly traffic alone without the readiness sample plan.
7. Show the trend from `daily` (see Charts). Skip this step when `daily` is absent.
8. Link to the xaiku dashboard for the remaining charts (Sankey, heatmap, radar): `https://xaiku.com/dashboard/{slug}/experiments/{experimentId}/analysis`. `{slug}` is the workspace's `slug` from `xaiku_list_orgs` (`personal` for the personal workspace), not its id.

## When automatic traffic is on

Automatic traffic is on by default for every experiment served through the SDK. xaiku moves each version's share of traffic toward the copy that is doing better, at most once an hour. Because traffic follows the results, the fixed-sample `leading`, `winner` and `significance` do not hold and are absent. That is not a plan limit and not missing data.

1. Render the table with the share and, when the rows carry it, the chance to be best. Drop the last two columns when the rows carry no `chanceToBeBest`:

```
| Variant | Imps | Conv | Rate | Share of traffic | Chance to be best | Risk if picked |
| v0 (control) | 1,204 | 58 | 4.8% | 10% | 3% | 1.2 pts |
| v1 | 4,310 | 259 | 6.0% | 90% | 97% | 0.01 pts |
```

2. If `suggestedWinnerId` is set, say so: *"v1 looks like the winner: 97% chance to be best."* When the rows carry no `chanceToBeBest`, say only *"v1 looks like the winner."* Then offer to promote it (see "Promoting the winner"). Never promote without asking.
3. If `suggestedWinnerId` is `null`, say there is no clear winner yet and, when the rows carry `chanceToBeBest`, name the version with the highest one as leading. xaiku suggests a winner once one version has a 95% chance to be best and every version has at least 100 views.
4. If the rows carry no `chanceToBeBest` (see `notIncluded`), show the shares and the suggested winner only. Do not call the version with the largest share the winner, and do not work out a chance to be best yourself.
5. If the user asks why traffic moved, read `log` and say it in plain words: *"Yesterday xaiku moved #1 from 50% to 70% of traffic."*

### Promoting the winner

Promoting gives the suggested winner all the traffic and archives every other version being served. An archived approved version loses its approval. A winner that was not approved yet, such as the control, is approved first.

1. Tell the user what will happen in plain words, name the versions that will be archived, and say they can be restored later (`xaiku_archive_variant` with `archived: false`).
2. Only after they agree, call `xaiku_promote_winner` with `winnerId` set to the `suggestedWinnerId` you showed them. On a live experiment pass `confirmLive: true`.
3. Confirm what happened from the result. If `approved` is `true`, say the winner was approved as part of it.

It is refused when there is no suggested winner. Say there is no clear winner yet; do not pick one yourself.

It is also refused when new results changed the suggested winner since you read them. Call `xaiku_get_analytics` again, show the user the new numbers, and ask again before promoting.

### Setting shares by hand

`xaiku_set_variant_weight` is refused while automatic traffic is on. If the user wants fixed shares, ask first, then call `xaiku_set_automatic_traffic` with `enabled: false`. Ask before turning it back on too: that replaces the shares they set. With it off, `leading`, `winner` and `significance` come back and steps 3 to 6 apply again. The user can also switch it themselves on the experiment's Integrate page: the Traffic split card has an `Automatic | By hand` switch. It asks first, and switching to By hand keeps every version's current share. A Manual publish experiment is always set by hand: it has no switch, and `xaiku_set_automatic_traffic` leaves it off.

## Charts

When the host can render charts, draw a line chart from `daily`: one line per variant, x = `date`, y = conversion rate (`conversions / impressions`) or impressions. Use only the values in `daily` — do not smooth, fill missing days, or extrapolate. When the host renders markdown only, show `daily` as a table (or a unicode sparkline per variant). If `daily` is empty, say there is no trend data yet. If `daily` is absent, the plan leaves it out (see Plan-dependent fields) — do not build a trend from `xaiku_list_events` instead.

## Red flags

| Thought | Reality |
|---|---|
| "I'll compute significance myself from the raw numbers" | No — call `xaiku_get_analytics`. The server handles it. |
| "The version in `leading` is the winner" | Only `winner` says so. |
| "`daily` is missing, so there is no data yet" | Check `notIncluded`. The plan leaves it out. |
| "I'll work out the p-value the plan leaves out" | No. Name the plan that adds it and stop. |
| "`winner` is missing, so nobody is ahead" | Check `automaticTraffic.on`. When it is on, read `automaticTraffic`. When it is off, the plan leaves `winner` out: read `leading`. |
| "The version with the biggest share is the winner" | Only `suggestedWinnerId` says so. |
| "The test data shows a winner" | No. When `dataset` is `test`, those are the team's own visits. |
| "It's live, so it is running fine" | Check `traffic.state`. When it is `paused`, visitors see the original copy. |
| "The user obviously wants the winner, I'll promote it" | Ask first. It archives every other version. |

## Next likely skill

`iterating-on-an-experiment` (if the user wants to push further) or return to orchestrator idle.
