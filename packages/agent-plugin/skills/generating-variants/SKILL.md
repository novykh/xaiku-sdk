---
name: generating-variants
description: Use when the user wants variants for an existing experiment — first generation or additional batches. Produces structurally distinct copy with phrase-level analysis.
---

# generating-variants

## Preconditions

- Experiment exists.
- Writing rules settled with the user (`setting-writing-rules`). With no rules set, xaiku writes in sentence case and as "I".

## Tools

- `xaiku_generate_variants(orgId, experimentId, count, force?)` — generates `count` new variants, up to 10 per call. After the first batch, a call without `force: true` is skipped and changes nothing; pass `force: true` whenever versions were generated before. Each variant carries one entry in `variant.parts`, keyed by part id, for every editable template part — each with its own phrase breakdown carrying emotions and gene types.
- `xaiku_create_variant(orgId, experimentId, fields, control?, normalize)` — adds a variant from the user's own text, only when they explicitly ask. Usually this is their current live copy as the control. Ask whether to clean up spacing and punctuation; pass `normalize: true` unless they decline. Their text is saved as typed; writing rules are not applied to it. `control: true` is refused while the experiment has a control that is not archived. Then call `xaiku_analyze_variant(orgId, variantId)` so phrase editing works on it.
- `xaiku_update_experiment(orgId, id, patch)` — `patch.variants` sets how many variants the experiment holds (1-32).

## Approving, control and archive

`xaiku_approve_variant(orgId, id, confirmLive?)`, `xaiku_unapprove_variant`, `xaiku_remove_variant_control` and `xaiku_archive_variant(orgId, id, archived?, confirmLive?)` take a variant `id`. `xaiku_set_variant_control(orgId, id, experimentId, confirmLive?)` also needs the `experimentId`. Pass `archived: false` to unarchive. `xaiku_set_variant_weight(orgId, id, weight)` sets how much traffic a version gets, when the user asks. It is refused while automatic traffic is on, which is the default: xaiku sets the shares itself. If the user wants to set them by hand, ask first, turn it off with `xaiku_set_automatic_traffic(orgId, experimentId, enabled)` (`enabled: false`), then set the weights. The user can also do this on the Integrate page's Traffic split card (`Automatic | By hand`). On a live experiment, ask the user first and pass `confirmLive: true` only after they agree. Archiving an approved version also removes its approval; tell the user. The last approved version of a live experiment cannot be archived. Neither can any version whose removal would leave visitors nothing to see, and its approval cannot be removed either.

An approved version is read-only. To change its text, offer to unapprove it, edit it, then approve it again.

**The control** is shown to visitors even when it is not approved. Say what will change before you do it, and pass on any `warnings` in the result:
- Setting a new control: the old one stays in the experiment, but visitors stop seeing it unless it is approved. The same goes for `xaiku_remove_variant_control`, which also leaves the results without a baseline. On a live experiment, removing the control is refused when it is the only version visitors see and it is not approved, even with `confirmLive: true`. Approve another version first, or set another control instead.
- Archiving the control is allowed. Visitors stop seeing it. Results keep comparing with its past numbers until another control is set.
- Unapproving the control is allowed. Visitors still see it while the experiment is live.

## Flow

1. Ask the user how many variants they want and suggest 3. Generate only once they have stated a number. Save it with `xaiku_update_experiment` (`variants`) before generating.
2. If this is the first generation and no control exists, explain what a control is in one line ("the version you compare against"). Offer to add their current live copy as the control (`xaiku_create_variant` with `control: true`), or to mark one generated version as control, or to continue without one.
3. Call `xaiku_generate_variants`. If it is refused because the experiment is already at its variant count, tell the user in plain words, ask whether to raise the number, then call `xaiku_update_experiment` and retry.
4. Show every version in full, as a visitor would read it (see "Talking to the user" in `using-xaiku`): all parts in page order, labelled in plain words, with how it feels in 1–2 words. Then add one line per version on what makes it different from the others.
5. Check the copy against what the user told you (tone, casing, "we" vs "I", parts that must stay fixed) and the writing rules, and flag mismatches in plain words before moving on.
   - **Every version breaks the same rule** ("I" instead of "we", a price format): fix the rule (`setting-writing-rules`), then offer either (a) archive those versions with `xaiku_archive_variant` and generate again, or (b) rewrite each affected field with `xaiku_set_field_text` and re-analyse with `xaiku_analyze_variant`. Never fix a whole-version problem phrase by phrase.
   - **A banned word is left in one version**: xaiku rewrites such a text only once. Offer other wording for that phrase (`editing-phrases`).
   - `xaiku_generate_variants` only adds versions; it never replaces them, and after the first batch it needs `force: true`. Archive the old ones if the user wants fresh ones instead.
6. If a tool returns a warning that a text is over a field's limit or has a forbidden word, the text is still saved. Tell the user and offer a shorter version or other wording.
7. Offer next moves: "Change a line in one version? See which one is likely to win? Approve them and launch?"

## Red flags

| Thought | Reality |
|---|---|
| "I'll generate 20 to be safe" | No — too many muddies the forecast. 3-5 is a healthy first batch. |
| "I'll pick the number of variants myself" | No — ask, suggest 3, and wait for the user's number. |
| "I'll write one variant myself and ask xaiku to make 4 more" | Only if the user explicitly asks for their own text. Add it with `xaiku_create_variant`, then offer `xaiku_analyze_variant` so it gets the same phrase analysis. Otherwise have xaiku generate. |

## Next likely skill

`editing-phrases` (if the user wants to refine one) or `reading-the-forecast` (if happy with the batch).
