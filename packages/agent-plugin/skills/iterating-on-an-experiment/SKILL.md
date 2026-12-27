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
| "Winner is clear, just use it" | `reading-results`, "Promoting the winner". It needs a winner suggested by xaiku and the user's yes. For a test published by hand there is nothing to promote: the user runs the winner in their own tool. |
| "Winner was clear, push the angle further" | New experiment generating more variants in the winning direction. Reuse the voice; set the winner as the new baseline. |
| "Mix of learnings across 2 experiments" | Create a fresh experiment and feed the top phrases from each as control context. |

## Flow

1. If the user means an earlier test and you do not know its id, call `xaiku_list_experiments(orgId)`. If several, ask which by name.
2. Summarize what we learned in one line (pull from `xaiku_get_analytics` + `xaiku_forecast_variants` if still available). If the test was published by hand and has no `addedResults`, ask for its numbers first (`publishing-manually`, "Adding results").
3. Offer 2-3 ideas for the next test. For each, show a sample line and say in plain words what the user would find out. Recommend one, then ask which they want to try.
4. Hand off to `creating-an-experiment` with seed context, or `generating-variants` if they want more variants on the existing experiment.

## Red flags

| Thought | Reality |
|---|---|
| "Archive the old experiment first" | Don't archive — you'll want to reference it. Just create the new one. |
| "Apply winning copy automatically" | No — let the user decide. They may want to test a refinement rather than ship the raw winner. Promoting (`xaiku_promote_winner`) happens only after they say yes. |

## Next likely skill

`creating-an-experiment` or `generating-variants`.
