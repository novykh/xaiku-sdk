---
name: iterating-on-an-experiment
description: 'Use when a copy test has results, or ended with no clear winner, and the user wants to refine, rerun or follow it up. Not for software tests.'
---

# iterating-on-an-experiment

## Preconditions

- Experiment has results (live + events collected, or numbers the user added for ads and emails) OR the user explicitly references a past experiment.

## Modes

| User signal | Next step |
|---|---|
| "Winner was weak, try different angle" | New experiment (use `creating-an-experiment` with findings as seed). |
| "Winner is clear, just use it" | `reading-results`, "Promoting the winner". It needs a winner suggested by xaiku and the user's yes. With shares set by hand, the other versions are archived instead ("Keeping the winner with shares by hand"). For a test published by hand there is nothing to promote: the user runs the winner in their own tool. |
| "Winner was clear, push the angle further" | New experiment generating more variants in the winning direction. Reuse the voice; the winner becomes the new control. |
| "It finished with no clear winner" | New experiment with a bolder difference: the same offer with another reason to care or another feeling, not another word. |
| "The shares changed, so there is no winner" | New experiment with the same versions, and the shares left alone once it runs. Duplicate in the dashboard's experiment menu copies the setup but not the versions, so add those again. |
| "Mix of learnings across 2 experiments" | Create a fresh experiment and feed the top phrases from each as control context. |

## Flow

1. If the user means an earlier test and you do not know its id, call `xaiku_list_experiments(orgId)`. If several, ask which by name.
2. Summarize what we learned in one line (pull from `xaiku_get_analytics` + `xaiku_forecast_variants` if still available). If the test was published by hand and has no `addedResults`, ask for its numbers first (`publishing-manually`, "Adding results").
3. Offer 2-3 ideas for the next test. For each, show a sample line and say in plain words what the user would find out. Recommend one, then ask which they want to try.
4. Hand off to `creating-an-experiment` with seed context. A follow-up is a new experiment, so its numbers start clean and the old result stays as it was. On a website or app, say now that the new test needs a small code change by whoever did the first one: the SDK stays installed, but the page has to name the new experiment (`integrating-the-sdk`).

## Same experiment or a new one

- **New wording for a version that has results**: add it as a new version, don't edit the old one. An edited version keeps the numbers of its old wording, and the two get mixed.
- **One more version in a running test** is fine (`generating-variants`). It is compared only from the day it joins, so it needs its own time to collect views.
- **On the Free plan** there is room for 1 experiment, and archived ones don't count. Offer to archive the finished one and ask first; its results stay. If it is still live on a site, archiving takes its copy off the page, so the winner should be in the site's own code before that (`going-live`, "Stopping a test").

## Red flags

| Thought | Reality |
|---|---|
| "Archive the old experiment first" | Only when the plan has no room for another, and after a yes. |
| "Apply winning copy automatically" | No — let the user decide. They may want to test a refinement rather than ship the raw winner. Promoting (`xaiku_promote_winner`) happens only after they say yes. |

## Next likely skill

`creating-an-experiment` or `generating-variants`.
