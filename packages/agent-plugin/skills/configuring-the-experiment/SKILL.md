---
name: configuring-the-experiment
description: 'Use when a xaiku experiment is not ready to go live, or the user sets its metric, baseline, traffic or smallest lift. Not for other statistics questions.'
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
| `baselineRate` | Current rate, as a decimal 0-1 (e.g., 0.05 = 5%). | Ask for the rate in the numbers the results will use (see below). Their own rough guess is fine. |
| `mde` | Minimum detectable effect, as a decimal 0-1 (e.g., 0.1 = 10%). | Ask what lift would be worth it to them. If they don't know, suggest 20% (0.2) as a start and say what it means: the test is planned to spot a version doing about a fifth better than today, such as 2.4% instead of 2%. Save it only if they agree. If they want none, carry on: it blocks nothing. |
| `weeklyTraffic` | Weekly volume expected, for all versions together. | Ask their rough weekly volume. Leave it out for a one-off send. |

The rate must be counted the way the results will be, or the plan is off. Weekly traffic is what the rate divides by, for all versions together. Suggest they look at their last report:

- **Ads**: clicks or conversions per impression. For conversions, divide by impressions, not by clicks.
- **Email**: unique clicks per delivered email, not opens.
- **Social**: clicks per impression.
- **SMS**: unique clicks per delivered text.
- **Push**: taps per delivered notification.
- **Pages**: conversions per page view. Someone who comes back counts again.
- **App or anything else**: people who act divided by people who see it. For an app, traffic is the weekly visitors to the screen.

## Tools

- `xaiku_get_readiness(orgId, experimentId)` — returns `{ blockers, warnings, readiness, isBlocked, stats: { requiredSamplePerVariant, totalSampleNeeded, estimatedDays, estimatedWeeks }, traffic }`. When `traffic.state` is `paused` and the SDK shows the test, say that visitors see the original copy until `traffic.resumesAt`, even on a live test. A test published by hand is not affected.
- `xaiku_get_experiment(orgId, id)` — reads the experiment. It takes `id`; the readiness tool takes `experimentId`.
- `xaiku_update_experiment(orgId, id, patch)` — `id` is the experiment id. Nest the four fields inside `samplePlan` in the patch. `samplePlan` replaces the whole saved plan, so read it with `xaiku_get_experiment`, merge, and send every field. A `baselineRate` of 1 or more is refused, and so is an `mde` that would lift the rate to 100% or more: tell the user why and ask for another number. A new experiment may have no `samplePlan` yet: start from an empty one, and never send `samplePlan: null`.

## What readiness codes mean

| Code | Kind | Meaning, in the user's words |
|---|---|---|
| `no_primary_metric` | blocker | xaiku doesn't know what counts as a win yet. |
| `no_control` | blocker | There is no version to compare against. |
| `no_approved_variants` | blocker | No new version is approved yet. |
| `archived` | blocker | The experiment is archived, so visitors can't see it. Offer to restore it with `xaiku_update_experiment` (`patch.archived: false`); its versions and results are still there. It takes a place in the plan again. If it is still marked live, restoring shows it to visitors: do it only after the user confirms, with `confirmLive: true`. |
| `no_traffic_estimate` | warning | No weekly visitor estimate, so no time estimate. |
| `no_baseline` | warning | No current rate, so no time estimate, and no winner for some tests (see Flow step 2). |
| `no_smallest_lift` | warning | No smallest lift is set. Without it, xaiku can't estimate how long the experiment takes. Unless traffic is automatic, it can't name a winner either. Readiness stays at 100%. |
| `too_many_variants` | warning | More than 4 versions with under 10,000 weekly visitors: the test will be slow. |
| `underpowered` | warning | At this traffic the test needs more than 90 days. Looking for a smaller lift makes the test longer, not shorter. |
| `variants_similar` | warning | Two versions are near-copies: almost the same words in every field, with similar feelings. A clear result could need a lot of visitors. It never blocks going live. `xaiku_check_variants` says which two and why. How much wording counts is a writing rule (`uniqueness.threshold`, see `setting-writing-rules`). |

## Flow

0. If you do not know the experiment id, call `xaiku_list_experiments(orgId)`. If one fits, use it. If several, ask the user which by name.
1. Call `xaiku_get_readiness`.
   If an analytics tool is connected (for example PostHog or Google Analytics), offer to read weekly traffic and the current rate from it. Tell the user how you measured them. Never guess a rate yourself.
2. If readiness < 1, or the warnings include `no_smallest_lift` (see the `mde` field above), walk through the missing fields one by one (or batch them in one question if the user is impatient).
   - They do not know the rate: carry on, it blocks nothing. Say once that without a rate and a smallest lift xaiku can show who is ahead, but cannot name a winner for a test published by hand or with fixed shares. Automatic traffic does not need them to suggest one.
   - A one-off send, such as one email to a list: ask for the list size and compare it with `stats.totalSampleNeeded`, the total for all versions together (it needs the rate and the lift). If the list is smaller, say that only a bigger lift will show. Do not quote weeks, and ignore `no_traffic_estimate`.
3. Clear the blockers about versions. Read them with `xaiku_list_variants` and show them to the user first:
   - `no_control`: ask which version is their current copy, or which approved version they want to compare against, then call `xaiku_set_variant_control`. If it is not there, ask for the text and add it with `xaiku_create_variant` and `control: true`.
   - `no_approved_variants`: ask which new versions they want in the test, then call `xaiku_approve_variant` for each one they name. The control does not count. With no new version yet, go to `generating-variants`.
4. Call `xaiku_get_experiment` to read the current `samplePlan`, merge the new values, then call `xaiku_update_experiment` with `patch.samplePlan` set to the merged values.
5. Re-call `xaiku_get_readiness` to confirm. Report the sample plan in plain English, reading from `stats.estimatedWeeks`: *"With 10,000 visitors a week and 5% signing up today, two versions need about 7 weeks to spot a 10% improvement, or 2 weeks for a 20% one."*
6. Flag any warnings. For `underpowered`, offer three ways out: look for a bigger lift, test fewer versions, or accept a longer run. For example, with 10,000 visitors a week, a 2% rate and two versions, spotting a 5% lift takes 64 weeks, 10% takes 17 and 20% takes 5. A bigger lift is quicker to spot, but a smaller real gain can go unnoticed.

## Red flags

| Thought | Reality |
|---|---|
| "I'll guess the baseline at 5%" | No. Ask the user: their rough guess is fine, yours is not. |
| "Readiness 80% is fine, let's launch" | Check whether the remaining 20% is blockers or warnings. Only warnings may be acceptable to bypass. |

## Next likely skill

`reading-the-forecast` or `going-live`.
