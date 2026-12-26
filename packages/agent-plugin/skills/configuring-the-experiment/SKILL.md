---
name: configuring-the-experiment
description: Use when readiness is below 100%, when going live is blocked, or when the user asks about metrics / baseline / traffic / significance. Sets the four config fields and reports readiness.
---

# configuring-the-experiment

## Preconditions

- Experiment exists. A missing control or approval is handled in the flow below.

## The four config fields

Config lives in the **`samplePlan` subdoc** on the experiment — NOT at the top level:

```
experiment.samplePlan = {
  primaryMetric: 'conversion_rate' | 'click_through_rate',
  baselineRate: 0-1 decimal,
  mde: 0-1 decimal (e.g., 0.1 = 10% minimum detectable effect),
  weeklyTraffic: positive integer,
}
```

| Field | What it is | How to get it from the user |
|---|---|---|
| `primaryMetric` | `"conversion_rate"` or `"click_through_rate"`. | Ask what "winning" looks like — a click or a conversion. |
| `baselineRate` | Current rate, as a decimal 0-1 (e.g., 0.05 = 5%). | Ask the current conversion/click-through rate for this page/ad/email. |
| `mde` | Minimum detectable effect, as a decimal 0-1 (e.g., 0.1 = 10%). | Default to 0.1 if they don't know. |
| `weeklyTraffic` | Weekly visitors/impressions expected. | Ask their rough weekly volume. |

## Tools

- `xaiku_get_readiness(orgId, experimentId)` — returns `{ blockers, warnings, readiness, isBlocked, stats: { requiredSamplePerVariant, totalSampleNeeded, estimatedDays, estimatedWeeks }, traffic }`. When `traffic.state` is `paused`, say that visitors see the original copy until `traffic.resumesAt`, even on a live test.
- `xaiku_get_experiment(orgId, id)` — reads the experiment. It takes `id`; the readiness tool takes `experimentId`.
- `xaiku_update_experiment(orgId, id, patch)` — `id` is the experiment id. Nest the four fields inside `samplePlan` in the patch. `samplePlan` replaces the whole saved plan, so read it with `xaiku_get_experiment`, merge, and send every field. A `baselineRate` of 1 or more is not saved and comes back `null`, and so does an `mde` that would lift the rate to 100% or more. A new experiment may have no `samplePlan` yet: start from an empty one, and never send `samplePlan: null`.

## What readiness codes mean

| Code | Kind | Meaning, in the user's words |
|---|---|---|
| `no_primary_metric` | blocker | xaiku doesn't know what counts as a win yet. |
| `no_control` | blocker | There is no version to compare against. |
| `no_approved_variants` | blocker | No new version is approved yet. |
| `no_traffic_estimate` | warning | No weekly visitor estimate, so no time estimate. |
| `no_baseline` | warning | No current rate, so no time estimate. |
| `too_many_variants` | warning | More than 4 versions with under 10,000 weekly visitors: the test will be slow. |
| `underpowered` | warning | At this traffic the test needs more than 90 days. |
| `variants_similar` | warning | Two of the versions in the test read almost the same, so telling them apart takes longer. Show the user where they overlap. How alike is too alike is a writing rule (`uniqueness.threshold`, see `setting-writing-rules`). |

## Flow

0. If you do not know the experiment id, call `xaiku_list_experiments(orgId)`. If one fits, use it. If several, ask the user which by name.
1. Call `xaiku_get_readiness`.
   If an analytics tool is connected (for example PostHog or Google Analytics), offer to read weekly traffic and the current rate from it. Tell the user how you measured them. Never guess a baseline.
2. If readiness < 1, walk through the missing fields one by one (or batch them in one question if the user is impatient).
3. Clear the blockers about versions. Read them with `xaiku_list_variants` and show them to the user first:
   - `no_control`: ask which version is their current copy, then call `xaiku_set_variant_control`. If it is not there, ask for the text and add it with `xaiku_create_variant` and `control: true`.
   - `no_approved_variants`: ask which new versions they want in the test, then call `xaiku_approve_variant` for each one they name. The control does not count. With no new version yet, go to `generating-variants`.
4. Call `xaiku_get_experiment` to read the current `samplePlan`, merge the new values, then call `xaiku_update_experiment` with `patch.samplePlan` set to the merged values.
5. Re-call `xaiku_get_readiness` to confirm. Report the sample plan in plain English, reading from `stats.estimatedWeeks`: *"With 10k weekly visitors at a 5% baseline, detecting a 10% lift needs ~2 weeks."*
6. Flag any warnings (e.g., `underpowered` → ask if they want to lower MDE or extend timeline).

## Red flags

| Thought | Reality |
|---|---|
| "I'll guess the baseline at 5%" | No — ask the user. Guessing distorts the sample plan. |
| "Readiness 80% is fine, let's launch" | Check whether the remaining 20% is blockers or warnings. Only warnings may be acceptable to bypass. |

## Next likely skill

`reading-the-forecast` or `going-live`.
