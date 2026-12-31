---
name: editing-phrases
description: 'Use when, in a xaiku test, the user asks what can I change, says something feels off or too salesy, wants it warmer, one change in all, or why versions are alike. Checks, snippets. Not for other copy.'
---

# editing-phrases

## Preconditions

- Versions exist.
- The version is not approved or archived. Those are read-only: suggestions and edits are refused, without using an AI action. Offer to unapprove it (`xaiku_unapprove_variant`) or unarchive it (`xaiku_archive_variant` with `archived: false`) first, and to approve it again after.
- If it already has results, read "A version that has results" before you change it.

## What a phrase is

xaiku breaks each part's text into phrases. Each phrase has:
- `text` — the phrase itself.
- `emotions[]` — 1-3 emotions, the strongest first (e.g., urgency, trust, anticipation).
- `geneType` — the job it does: Emotional (touches a feeling), Formatting (symbols and punctuation), Descriptive (describes the offer), Positioning (where things sit in the message), Functional (gets people to act).

You reference a phrase by `{ attr: "<part_id>", phraseIndex: N }`.

### In the dashboard

Clicking a phrase opens three tabs. **Revise** has a box for the user's own words and 3 suggestions. **Emotion** lists the phrase's feelings, each with More, Less and Different. **Gene type** offers the phrase doing another job. Tools beside the versions change many of them at once. Everything below does the same from chat.

## When something feels off

When the user asks what they can change, or dislikes a version without knowing why, show them what xaiku sees:

1. Read the versions with `xaiku_list_variants`. It has the phrases and emotions of each part.
2. Show the version they mean phrase by phrase, with the feeling xaiku found for each:

   > **#1's subhead, phrase by phrase**
   > "Sign in with email, Google, GitHub or SSO." — reassuring
   > "I will set up your account" — personal, odd next to the rest

3. Say which phrase you suspect and why, in one line.
4. Close with 2-3 things they could ask for, in their real words and of different kinds: another way to say that phrase, more or less of a feeling, their own words, one change in every version. Ask which one to try. The new wording then comes from xaiku, not from you.

## Missing phrases or feelings

If a part has text but no phrases, or a phrase has no emotions, repair it before you show its phrases or offer to change them. This happens with older versions. Say in plain words that xaiku is reading the parts and feelings again, and call `xaiku_analyze_variant(orgId, variantId, changedField?)`, with `changedField` when only one part needs it. It changes no text, so it also works on approved and live versions. If it fails, say so and show the copy without feelings. Never make up emotions. An empty optional part has nothing to repair.

## From what they say to the tool

| The user says | Do this |
|---|---|
| "Other ways to say this", "too long", "not how we talk" | `xaiku_generate_phrase_alternatives(orgId, variantId, attr, phraseIndex?, query?)`: up to 3 wordings of the phrase, or of the whole part without `phraseIndex`. xaiku reads `query` as the user's new text, not as an instruction: use it only for words the user gave, and leave it out for wishes like "warmer" or "shorter". Leave out suggestions that don't solve their problem. |
| "Too salesy", "make it warmer", "more trust", "less pushy" | `xaiku_adjust_emotion(orgId, variantId, attr, phraseIndex, emotion)`: one rewrite. `emotion` is free text, see below. |
| "This should tell people what to do", "just describe it" | `xaiku_rewrite_gene_type(orgId, variantId, attr, phraseIndex, targetGeneTypes[])` |
| Their own words for a phrase | `xaiku_apply_phrase` with their words, without `emotions` and `geneType`: xaiku reads them from the new text. |
| Their own text for a whole part, or a part of another version | `xaiku_set_field_text` |
| The same change in several versions | "Changing many versions at once" |
| "Anything wrong with these?" | `xaiku_check_variants` |
| "Why are these so alike?", "what is really different?" | "Comparing versions" |
| "Write these again", "all new ones" | `xaiku_regenerate_variants` (`generating-variants`) |

The first three only suggest: nothing is saved until the user picks. Each call uses one AI action. Suggestions follow the writing rules, and the text around the phrase stays as it is. One with a forbidden word or over the limit can still come back: check before showing it.

**Turning a feeling up or down.** In `emotion`, send what the dashboard's buttons send, with a feeling the phrase has now:
- `more <feeling>` for a stronger one,
- `less <feeling>` for a softer one,
- `not <feeling>` for a different one.

Or name the feeling the user asked for, such as `warmer`. When they say it about a whole part ("the subhead is too salesy"), pick the phrase that causes it, change that one, and tell them which one you picked. If the full line doesn't read well with the rewrite, don't offer it: ask for suggestions for the whole part, without `phraseIndex` or `query`, and recommend the one closest to the feeling. If the user wants to go further, save that one first, then ask for more again.

**A whole line feels wrong.** Find the phrase that causes it and change that first. If the whole line has to go, ask for suggestions without `phraseIndex`: up to 3 other ways to say all of it. Save the one they pick with `xaiku_set_field_text` and `normalize: false`, since it is xaiku's own text.

## Saving

- `xaiku_apply_phrase(orgId, variantId, attr, phraseIndex, phrase, normalize, emotions?, geneType?, confirmLive?)` — swaps the phrase and saves. For a suggestion, pass its `emotions` and `geneType` exactly as they came back. Before another edit in the same part, read the next `phraseIndex` from the result: phrases can move.
- `xaiku_set_field_text(orgId, variantId, field, text, normalize, confirmLive?)` — replaces a whole part with the user's text or a whole-line suggestion they picked, exactly as given; writing rules are not applied to it. xaiku finds its phrases and feelings and saves in one step.

For the user's own words, ask whether to clean up spacing and punctuation; pass `normalize: true` unless they decline.

If the tool says nothing was saved, tell the user the old text is still there, and try once more.

On a live experiment, ask before changing anything, and pass `confirmLive: true` only after they agree. Text over a limit or with a forbidden word is still saved and comes back with a warning: tell the user and offer other wording.

## A version that has results

Its numbers belong to the old wording, and an edit doesn't reset them: old and new wording would be counted together. So suggest a new version, and leave this one as it is. After a yes, copy it with `xaiku_create_variant` (the same text in every part, `normalize: false`) and make the change in the copy. This works for an approved version too, which can't be edited itself. Visitors don't see the copy until the user approves it.

If they still want the edit, go ahead and save it. The result repeats this in `warnings`. A typo is a good reason to just edit.

## Flow for one phrase

1. Settle which version, which part, and what should change. Ask in plain words ("the second sentence of the subhead"), never by index. If they can't say, start at "When something feels off".
2. Call the tool that fits.
3. **Show each suggestion in place, not as a fragment.** Every one comes back with `text`: the full part with the new phrase in it. Start with the part as it is now, then each option with the changed words in **bold**, how it feels, and what that changes:

   > **Subhead now:** Use your email, Google, GitHub or SSO. I will set up your account if you're new. — *feels: personal, odd*
   > **a.** Use your email, Google, GitHub or SSO. **First time? We'll create your account.** — *feels: welcoming, clear.* Speaks to new visitors directly.
   > **b.** …

   Recommend one and say why in one line.
4. When the user picks, save it with `xaiku_apply_phrase` (a whole line: `xaiku_set_field_text`).
5. Read the version again with `xaiku_list_variants` and show it whole. If the saved text doesn't have the new phrase, say so plainly and stop editing.

## Changing many versions at once

`xaiku_edit_variants(orgId, experimentId, action, variantIds?, fields?, preview?, confirmLive?)`, plus what the action takes. Leave out `variantIds` for every version that can be edited, and `fields` for every part. Approved versions and the control are skipped. The control is today's live copy, so leave it as it is, also when the user says "all versions", unless the user names it. Say that you left it.

| The user says | `action` and what it takes |
|---|---|
| "Title Case on all the buttons" | `change_case`, with `casing`: `sentence`, `title`, `upper` or `lower` |
| "Tidy up the quotes and dashes" | `clean_up` |
| "Use our word swaps on these" | `apply_replace_rules`: the replace rules saved in the writing rules |
| "Make the old ones follow the new rules" | `apply_writing_rules`: casing, punctuation, replace rules and names. It leaves Title Case alone, because it can't tell a name from a capitalised word: use `change_case` for that. It cannot change who is speaking or reword a banned phrase. |
| "Change 'login' to 'sign in' everywhere" | `find_replace`, with `find`, `replace` (empty deletes the text), `wholeWord?` (default true; `false` to match inside words), `matchCase?` (default false), `preserveCase?` (default true: keeps the capitals of the text it replaces; `false` for a name with exact spelling) |
| "Add 'No card needed' to every subhead" | `add_text`, with `text`, `position` (`append` or `prepend`), `separator?`. Normally pass one, such as a space: without it the two texts touch. |

1. Call it with `preview: true`. Nothing is saved and no AI action is used. `find_replace` and `add_text` also tidy spacing and punctuation in every part they cover, and the preview shows it.
2. Show each change before and after, by version name, any `warnings` (also when a version already has results), and which versions were skipped and why. With many changes, show a few and the total. Point out lines that now read badly. If nothing matched, say so and offer the wording those versions do use.
3. Ask if you should go ahead.
4. After a yes, make the same call without `preview`. If it is refused, nothing was changed. If the tool says the change may already be saved, read the versions with `xaiku_list_variants` before trying again.

A change that should also hold for future versions is a writing rule: offer to save it (`setting-writing-rules`).

## Checks

`xaiku_check_variants(orgId, experimentId, compare?)` looks for banned words, ALL CAPS, too much punctuation or emoji, a product name or price written differently from the rules (a text without them is fine), and near-copies. It changes nothing and uses no AI. Tell the user what matters and offer a fix from the tables above. A near-copy comes with both names, what was swapped in each part and advice.

## Comparing versions

A test compares ways of saying one idea, so its versions are meant to have things in common. Unless the user wants something else, every version keeps the same offer, facts and action, and differs in the feeling, the wording or the reason to care. "How similar are they?" is the wrong question. Answer this one: what stays the same, what differs, and what will the test teach?

**Get the facts.** Before you say anything about how alike versions are, call `xaiku_check_variants` and read `comparisons`:
- It compares each version with Control. Without a Control it is empty.
- For "why are #1 and #2 alike?", pass `compare` with their two ids.
- Each pair has `nearCopy` and, per part, the share of words in common (the product name and required text left out), the shared text, the feelings the second version adds and drops, and a short summary. The share counts words only; it is not a score for the whole version. No added or dropped feelings can also mean none are saved ("Missing phrases or feelings").

**Explain it in plain words:**
1. What stays the same.
2. Where the difference is: the headline, the text or the button.
3. What the result can teach. When several parts differ, it shows which version won, not which change caused it. Small differences usually need more visitors before a result is clear.

**Say whose words they are.** xaiku's facts are the words and the saved feelings. What a line means is your reading, so say so. Never invent a reason or a percentage.

**Read the versions too.** xaiku compares words, feelings, numbers and question marks, not meaning. Point out when two versions say the same thing in other words ("Start testing" and "Begin testing"), or when one changes the offer or a number: that is a different offer, so ask if it is meant.

**Keep it in proportion.** Shared words are normal. Bring up near-copies only when xaiku flags them (`nearCopy`, a check result or the `variants_similar` warning). It never blocks going live, and likeness says nothing about which one will win.

An example with made-up versions, for "why are #1 and #2 alike?":

> **Same in both:** the offer, the text under the headline and the button.
> **Different:** the headline. #1: "Let xaiku find the copy that works for you". #2: "Stop guessing which words sell".
> **From xaiku:** the text and button match word for word, and the headlines share no words. It saved relief for #1's headline and frustration for #2's.
> **My reading:** #1 offers to take the work off you, #2 names what bothers you now. Same offer, two reasons to care.
> **What the test teaches:** which of these headlines gets more people to act. It is a good test as it is.

## Snippets

Snippets are lines the user saved to use again, such as a guarantee or a legal note. They are not code.
- `xaiku_list_snippets(orgId)` — lists them. Add one to versions with `add_text`.
- `xaiku_create_snippet(orgId, title, content, tags?)` — saves a line when the user asks to keep it. Changing or deleting one is done in the dashboard.

## Red flags

| Thought | Reality |
|---|---|
| "I can write the alternatives myself" | No. xaiku's suggestions follow the voice, the rules and the limits, and come with their feelings. |
| "I'll rewrite the whole part to change one phrase" | No. Change the phrase; the rest keeps its phrases and feelings. |
| "I'll fix the casing or 'I' → 'we' phrase by phrase" | No. Use `apply_writing_rules` for casing, or `change_case` when the copy is in Title Case. For "I" → "we", fix the rule (`setting-writing-rules`) and have the versions written again. |

## Next likely skill

Another edit, or approving the version if the user is happy with it: an edit doesn't approve it. Then `reading-the-forecast` if `test.canForecast` is true, otherwise what `test.next` says. If the edit was made to fix a phrase AI models misread, run AI reads again (`reading-ai-reads`): the saved reads are about the old copy.
