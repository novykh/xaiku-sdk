---
name: publishing-manually
description: Use when the user is on the manual delivery path — ads, email, social, push, SMS. They take approved variants and paste them into their ad platform / email tool. No code needed.
---

# publishing-manually

## Preconditions

- `going-live` gate passed.
- Channel is non-SDK (Google Ads, Meta Ads, email, LinkedIn, X, push, SMS, etc.).

## Tools

- `xaiku_list_variants(orgId, experimentId)` — keep the control and those with `approved: true`, and leave out archived ones.
- `xaiku_update_integration(orgId, experimentId, integration, confirmLive?)` — `integration` is an object with `method` and `status`. Fields left out keep their saved value. On a live experiment, leaving live or switching the method needs `confirmLive: true`.
- `xaiku_go_live(orgId, experimentId)`

## Flow

1. Fetch the control and the approved versions.
2. Present them in a clean format appropriate for the channel:
   - **Ads**: one block per variant, each field labeled, character count shown.
   - **Email subjects**: a bulleted list of subjects.
   - **Social posts**: one post per variant, ready to paste.
3. Explain traffic split: "Run each version for the same time with equal weight."
4. Call `xaiku_get_integration` first. If the experiment is already live, do not change its status or its method: setting "testing" takes it offline for visitors, and switching between the SDK and publishing by hand turns xaiku's automatic traffic and suggested winner on or off. If its saved method is already `"manual"`, leave it as it is. If the user wants it back in testing, or wants to switch the method, say what changes in plain words, ask, and only then retry with `confirmLive: true`. Otherwise call `xaiku_update_integration` with `method: "manual"` and `status: "testing"`, then `xaiku_go_live`.
5. Be honest about results: xaiku cannot import numbers from ad or email tools yet, so it will not show a winner for this test. They compare the versions in their own tool. If they tell you which won, you can help write the next round (`iterating-on-an-experiment`).

## Rendering tips

- Maya sees markdown. Make tables tidy. Show character counts inline (`Headline: "Summer sale — 50% off" (22/30)`).
- Never show variant IDs in the copy block; show them in a separate reference table so she can tell you which one flopped.

## Red flags

| Thought | Reality |
|---|---|
| "Give her the SDK snippet anyway" | No — she doesn't have a codebase. Respect the channel. |
| "Recommend she use a specific ad platform" | No — that's not our call. Work with whatever she's using. |

## Next likely skill

`iterating-on-an-experiment` (once she knows which version won in her own tool).
