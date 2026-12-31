---
name: generating-variants
description: 'Use when the user wants versions written, added, replaced or approved in an existing xaiku experiment, the first batch or more.'
---

# generating-variants

## Preconditions

- Experiment exists.
- Writing rules settled with the user (`setting-writing-rules`). With no rules set, xaiku writes in sentence case, with the company speaking as "we".

## Tools

- `xaiku_generate_variants(orgId, experimentId, count, force?, direction?)` — generates `count` new variants, up to 10 per call. After the first batch, a call without `force: true` is skipped and changes nothing; pass `force: true` whenever versions were generated before. Each part comes back split into phrases, with their emotions and gene types.
  `direction` is what the user wants from this batch only, up to 1000 characters, such as "one version for each kind of customer" or "shorter, and try a question". It is used once and not saved, so it goes here and never in `notes`. Writing rules win over it. What should hold for every batch is a writing rule (`setting-writing-rules`) or a fact for `notes`.
- `xaiku_regenerate_variants(orgId, experimentId, variantIds, direction?, confirmLive?)` — archives the versions you name, up to 10, and writes as many new ones in their place, following today's writing rules. Approved versions and the control are kept. Name the versions and ask first: the new ones get new numbers and don't keep edits made to the old ones, which can be unarchived. A version approved or edited in the meantime is kept and comes back in `skippedIds`: tell the user which. If fewer versions came back than asked for, nothing is saved or archived: try once more.
- `xaiku_create_variant(orgId, experimentId, fields, control?, normalize, confirmLive?)` — adds a variant from given text, once the user asks for it or agrees. It is for their own text, usually their current live copy as the control, and for a copy of a version that already has results (`editing-phrases`, "A version that has results"). Ask whether to clean up spacing and punctuation; pass `normalize: true` unless they decline. Their text is saved as typed; writing rules are not applied to it. `control: true` is refused while the experiment has a control that is not archived. On a live experiment visitors see the new control at once, so ask first and pass `confirmLive: true` after a yes. xaiku finds the phrases and feelings and saves everything in one step. If that fails nothing is saved: say so and try once more.
- `xaiku_update_experiment(orgId, id, patch)` — `patch.variants` sets how many variants the experiment holds (1-32).

## Approving, control and archive

After any of these, read `test` in the result before you say what is in the test or what comes next (`using-xaiku`, "Where the test stands").

**A like is a shortlist, an approval is a choice.** `xaiku_like_variant(orgId, id, liked, confirmLive?)` sets the heart, as in the dashboard. Visitors see nothing new. Approving puts a version in the test, and likes it too.
- "I like #2", "keep #2 and #3 in mind" while the user is still looking: like them.
- "Use #2", "go with #2 and #3", or "I like #2" when you asked which to test: approve them.
- Ask only if it is unclear, once: *"Put #2 in the test, or just shortlist it?"*
- `liked: false` on an approved version also removes its approval: tell the user before you do it.

`xaiku_approve_variant(orgId, id, confirmLive?)`, `xaiku_unapprove_variant`, `xaiku_remove_variant_control` and `xaiku_archive_variant(orgId, id, archived?, confirmLive?)` take a variant `id`. `xaiku_set_variant_control(orgId, id, experimentId, confirmLive?)` also needs the `experimentId`. Pass `archived: false` to unarchive. `xaiku_set_variant_weight(orgId, id, weight, confirmNoWinner?)` sets how much traffic a version gets, when the user asks. Weights are relative: a version's share is its weight divided by the sum of the weights of all versions shown, and the default is 5. So 20 beside two 5s is 67%, not 20%. Check the returned `shares` and tell the user those. It is refused while automatic traffic is on, which is the default: xaiku sets the shares itself. If the user wants to set them by hand, ask first, turn it off with `xaiku_set_automatic_traffic(orgId, experimentId, enabled, confirmNoWinner?)` (`enabled: false`), then set the weights. The user can also do this on the Integrate page's Traffic split card (`Automatic | By hand`).

Say this first when the test already has results: once shares are moved by hand, or automatic traffic is turned off after moving them, xaiku can no longer name a winner for it, because comparing the versions wouldn't be fair any more. If they haven't moved yet, turning it off costs nothing. When a change would cost the winner, `xaiku_set_variant_weight` and `xaiku_set_automatic_traffic` refuse it until you pass `confirmNoWinner: true`: do that only after the user agrees. They take no `confirmLive`. The tools above that do take it are refused on a live experiment until the user has agreed and you pass `confirmLive: true`.

**Adding a version to a running test** works: approving it shows it to visitors, and the result has `shares`, so tell the user what it gets. In a running test it is compared with Control only from the day it joins, so it needs its own time to collect views. It doesn't cost the winner.

Archiving an approved version also removes its approval; tell the user. The last approved version of a live experiment cannot be archived. Neither can any version whose removal would leave visitors nothing to see, and its approval cannot be removed either.

An approved version is read-only. To change its text, offer to unapprove it, edit it, then approve it again. If it already has results, suggest a new version instead, starting from a copy: an edited version keeps the numbers of its old wording (`editing-phrases`, "A version that has results").

**The control** is shown to visitors without approval, so it needs none. Say what will change before you do it, and pass on any `warnings` in the result:
- Setting a new control: the old one stays in the experiment, but visitors stop seeing it unless it is approved. The same goes for `xaiku_remove_variant_control`, which also leaves the results without a baseline. On a live experiment, removing the control is refused when it is the only version visitors see and it is not approved, even with `confirmLive: true`. Approve another version first, or set another control instead.
- Archiving the control is allowed. Visitors stop seeing it. Results keep comparing with its past numbers until another control is set.
- Unapproving the control is allowed. Visitors still see it while the experiment is live.

## Flow

1. Check that `notes` says what is offered, to whom, and what may be claimed. If that is missing and the user has not said it, ask one plain question, such as *"What should people know about it before they click?"* Add the answer to `notes` (`xaiku_update_experiment`), keeping what is there. If they would rather skip it, go on.
2. Ask the user how many variants they want and suggest 3. Generate only once they have stated a number. `variants` is how many the experiment holds in total, so save what is already there (not archived, without the control) plus the new ones, with `xaiku_update_experiment`, before generating. With 3 there and 3 more wanted, save 6. Never lower it.
3. If this is the first generation and there is no control, explain what a control is in one line ("the version you compare against"). Offer to add their current live copy as the control (`xaiku_create_variant` with `control: true`), or to mark one generated version as control, or to continue without one. Their current copy in `notes`, or in the chat, is not the control until you add it this way.
4. Call `xaiku_generate_variants`, with `direction` if they asked for something special this time. If it is refused because the experiment is already at its variant count, tell the user in plain words, ask whether to raise the number, then call `xaiku_update_experiment` and retry. If xaiku can't be reached, say so and offer to try again; don't write stand-in versions.
5. Show them ("Show the versions" below).
6. Check the copy against what the user told you (tone, casing, who is speaking, parts that must stay fixed) and the writing rules, and flag mismatches in plain words before moving on.
   - **Every version breaks the same rule** ("I" instead of "we", a price format): fix the rule (`setting-writing-rules`), then offer to have the versions written again (`xaiku_regenerate_variants`). For casing, punctuation, replace rules and names, `apply_writing_rules` (or `change_case` for copy in Title Case) changes them in place (`editing-phrases`, "Changing many versions at once"). Never fix a whole-version problem phrase by phrase.
   - **A banned word is left in one version**: xaiku rewrites such a text only once. Offer other wording for that phrase (`editing-phrases`).
   - `xaiku_generate_variants` only adds versions. To swap old ones for fresh ones, use `xaiku_regenerate_variants`.
7. If a tool returns a warning that a text is over a field's limit or has a forbidden word, the text is still saved. Tell the user and offer a shorter version or other wording.

## Show the versions

Do this for new versions and for text the user added. xaiku found how every phrase feels, and the user sees that only if you say it.

1. **The full copy**, one block per version, only the parts it has, in page order. Say how it feels in 1-2 plain words, taken from the `emotions` xaiku returned, and what makes it different:

   > **#1** — feels: clear, curious. Speaks to people coming back.
   > **Headline:** See your servers live
   > **Button:** Send link

2. **What needs attention**, from steps 6 and 7. Versions share the offer, facts and action, so shared words are normal. If two say the same thing in other words, or one changes the offer or a number, say so and offer other wording (`editing-phrases`, "Comparing versions").
3. **What they can ask for**, always last: one line that any phrase or feeling can change while the rest stays, then 2-3 example requests they could send as they are. Build them from phrases and feelings in the copy above, and vary them each time: other ways to say one phrase, more or less of a feeling, one change in every version, their own words. One can be the next step. Offer a forecast only when `test.canForecast` is true.

## Red flags

| Thought | Reality |
|---|---|
| "I'll generate 20 to be safe" | No — too many muddies the forecast. 3-5 is a healthy first batch. |
| "I'll pick the number of variants myself" | No — ask, suggest 3, and wait for the user's number. |
| "I'll write one variant myself and ask xaiku to make 4 more" | No. Your drafts are not saved as versions. Put the idea in `direction` and let xaiku write it. |
| "I'll add 'one per customer type' to `notes`" | No. It would shape every later batch and edit. Use `direction`. If `notes` still holds such a request from before, offer to take it out. |

## Next likely skill

When the user asks what they can change, dislikes something, or can't say what is wrong, open `editing-phrases` first, then answer: it has xaiku's tools for new wording and feelings. When they are happy with the versions, approve the ones they choose. Then `reading-the-forecast` if `test.canForecast` is true, otherwise what `test.next` says.
