---
name: going-live
description: 'Use when the user wants to launch or stop a xaiku experiment. Checks that it is ready, then continues with the SDK or manual publishing. Not for shipping code or other launches.'
---

# going-live

## Preconditions

- The experiment has a control and at least one approved version besides it. `test` from `xaiku_list_variants` says so: `control` is not `null`, and `approved` has a label.

## Flow

1. If you do not know the experiment id, call `xaiku_list_experiments(orgId)`. If several, ask the user which by name.
2. Call `xaiku_get_readiness(orgId, experimentId)`. If the SDK will show the test and `traffic.state` is `paused`, say that visitors will see the original copy until `traffic.resumesAt`, even once the test is live. A test published by hand is not affected. If `blockers` is non-empty, stop. Hand back to `configuring-the-experiment` with the blocker list.
3. Say which versions are in the test, from `test.shown`. The control is one of them, without approval. If there are warnings, tell the user and ask if they want to proceed anyway.
4. Ask the user which delivery path:
   - **SDK** — the variants will be served by your code (website/app/landing page).
   - **Manual** — you'll paste copy into another tool (ads, email, social, push, SMS), and bring the numbers back when it has run.
   If the persona/channel hints from the orchestrator already answered this, don't re-ask.
5. With the SDK, automatic traffic is on by default: once live, xaiku starts sending more visitors to the copy that does better. Tell the user and ask if that is OK. If they want fixed shares, call `xaiku_set_automatic_traffic` with `enabled: false` before going live. With manual, xaiku moves no traffic and records nothing by itself: the user adds the numbers later (`publishing-manually`, "Adding results").
6. Hand off to `integrating-the-sdk` or `publishing-manually`. Those skills save the method and call `xaiku_go_live` when their prep is complete. With no method saved, going live saves one from the channel: `sdk` for web and app, `manual` for everything else. So when the SDK shows the copy on another channel, method `sdk` must be saved first.

## Before launch

If the user asks how AI models will describe the copy, run AI reads first (`reading-ai-reads`). It is optional and never blocks a launch.

## Stopping a test

When the user wants to stop, pause or take down a live test:

1. Check how it runs with `xaiku_get_integration`, say in plain words what will happen, and ask:
   - **SDK**: visitors see the copy in the site's own code. The results stay.
   - **By hand**: xaiku only marks the test as stopped. The published copy stays where the user put it, so they take it down there. The results stay.
2. After a yes, call `xaiku_update_integration` with `integration: { status: "pending" }` and `confirmLive: true`.

If the SDK test has a winner that visitors should keep seeing, promote it and leave the test live instead (`reading-results`, "Promoting the winner").

After a promotion the winner reaches visitors only through the live test. Before you stop one, suggest putting the promoted winner in the site's own code first, or visitors go back to whatever is there now.

## Starting again

Going live again after a stop continues the same results, it doesn't reset them. Tell the user. For a clean start they need a new experiment.

## Red flags

| Thought | Reality |
|---|---|
| "Blockers don't really matter" | They do. Launching without a primary metric means xaiku can't tell you who won. |
| "SDK is better than manual" | They're both fine. Match the user's actual channel. |

## Next likely skill

`integrating-the-sdk` or `publishing-manually`.
