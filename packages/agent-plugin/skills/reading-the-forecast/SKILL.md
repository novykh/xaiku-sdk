---
name: reading-the-forecast
description: 'Use when the user wants the versions of a xaiku experiment forecast, or asks which one will likely do better before launch.'
---

# reading-the-forecast

## Preconditions

- At least 2 versions, counting only the control and the approved ones. A control and one approved version is enough; so are two approved versions with no control. The control needs no approval.
- A paid plan. `test.canForecast` covers both: when it is false, don't offer a forecast.

## Tool

- `xaiku_forecast_variants(orgId, experimentId)` — scores the control and the approved versions: returns 5-dim scores per variant, a ranking and a top insight. Each item carries a `label`.

## The 5 dimensions

| Dimension | What it measures |
|---|---|
| Readability | Clarity, flow, scannability |
| Relevance | Audience-message fit |
| Urgency | Time pressure, scarcity |
| Specificity | Concrete details vs. vague claims |
| Trust | Credibility, authentic tone |

## Flow

1. Call `xaiku_forecast_variants`.
2. Show the leaderboard as a markdown table: rank, the variant `label` as the tool returns it, and the scores the tool returns. Show only what the tool returned.
   Every score and every `vsControl.delta` ("+18% vs control") is xaiku's estimate from reading the copy, not a measurement. Say "xaiku estimates". `vsControl` is only present when the experiment has a control.
3. Highlight the top insight — the forecast's one-line summary of what separates the leader.
4. Offer follow-ups: "Edit a phrase on the runner-up? Launch? Generate more variants?" An approved version is read-only, so editing the runner-up means unapproving it, editing, approving it again and running a new forecast. Offer all of that as one step. If the version already has results, offer the new wording as a new version instead (`editing-phrases`, "A version that has results").

## Not enough variants

If the tool returns `needs_more_variants`, tell the user it takes 2 versions, counting the control and the approved ones, and offer to approve one or add more. `test.control` and `test.approved` from `xaiku_list_variants` say what is there already.

## No forecast on this plan

If the tool says `Forecasts start on Starter.`, say so once and carry on without scores. Never make up scores instead.

## Red flags

| Thought | Reality |
|---|---|
| "The top variant will definitely win" | No — forecast is a prediction. Real traffic is truth. |
| "#1 and #2 are alike, so there will be no clear winner" | Likeness says nothing about which one will win. Say what differs and what the test can teach (`editing-phrases`, "Comparing versions"). |
| "Let me estimate scores for variants not in the approved set" | No — forecast only scores the control and approved variants. Approve first, then forecast. |
| "The forecast and AI reads say the same thing" | Keep them apart. The forecast is a prediction of how people respond. AI reads (`reading-ai-reads`) are what AI models said back about the copy. Never fold one into the other, and never turn AI reads into a score. |

## Next likely skill

`going-live`, or back to `editing-phrases` to refine based on the forecast. If the user asks how AI models will describe the copy, use `reading-ai-reads`.
