---
name: editing-phrases
description: 'Use when the user wants to refine one phrase in one variant: revise (3 alternatives), shift its emotion, or rewrite it as another gene type (e.g., descriptive to functional).'
---

# editing-phrases

## Preconditions

- Variants exist.
- The user has named which variant and which phrase to edit (by index or by pointing at the text).
- The version is not approved or archived. Those are read-only: suggestions and edits are refused, without using an AI action. Offer to unapprove it (`xaiku_unapprove_variant`) or unarchive it (`xaiku_archive_variant` with `archived: false`) first, and to approve it again after.

## What a phrase is

xaiku breaks each field's text into semantic phrases. Each phrase has:
- `text` — the phrase itself.
- `emotions[]` — 1-3 detected emotions (e.g., urgency, trust, anticipation).
- `geneType` — one of Emotional / Formatting / Descriptive / Positioning / Functional.

You reference a phrase by `{ attr: "<field_id>", phraseIndex: N }`.

## Modes

| Mode | Tool | Use when |
|---|---|---|
| Revise | `xaiku_generate_phrase_alternatives(orgId, variantId, attr, phraseIndex, query?)` | User wants up to 3 different phrasings of the same phrase. |
| Emotion | `xaiku_adjust_emotion(orgId, variantId, attr, phraseIndex, emotion)` | User wants this phrase to feel urgent / trusting / exclusive (etc.) instead. |
| Gene type | `xaiku_rewrite_gene_type(orgId, variantId, attr, phraseIndex, targetGeneTypes[])` | User wants to switch the phrase's rhetorical role — e.g., from descriptive to functional (CTA). |

All three take `variantId` (not experimentId) because phrase edits are variant-scoped. Each call uses one AI action from the plan's allowance. Suggestions follow the writing rules of the experiment and its voice, and the text around the phrase stays as it is. Suggestions with a forbidden word or over the limit are left out while others remain, so one can still come back: check before showing it.

## Persisting a picked phrase

These three tools only *propose* alternatives — they do not mutate the variant. To persist the user's chosen phrase, call:

- `xaiku_apply_phrase(orgId, variantId, attr, phraseIndex, phrase, normalize, emotions?, geneType?, confirmLive?)` — replaces the phrase inside the part's text and saves it. Pass the `emotions` and `geneType` exactly as the chosen suggestion returned them; left out, the old phrase's stay. Before another edit in the same field, read the next `phraseIndex` from the result: phrases can move. Ask whether to clean up spacing and punctuation; pass `normalize: true` unless the user declines.

## Replacing a whole field

If the user wants their own text for a whole field, call `xaiku_set_field_text(orgId, variantId, field, text, normalize, confirmLive?)`, then `xaiku_analyze_variant(orgId, variantId)` so phrase tools work again. Their text is saved as typed; writing rules are not applied to it.

## Live experiments and warnings

- On a live experiment, ask the user before changing anything, and pass `confirmLive: true` only after they agree.
- Text over a field's limit or with a forbidden word is still saved, and the tool returns a warning. Tell the user and offer a shorter version or other wording.
- Refer to versions by their dashboard label (Control, #1, #2…).

## Flow

1. Confirm which version, which part, and what should change. Ask in plain words ("the second sentence of the subhead"), never by index.
2. Call the right proposal tool.
3. **Show each alternative in context, not as a fragment.** Every alternative comes back with `text`: the full part with the new phrase already swapped in. For each one, show:
   - the full part as it would read, with the changed words in **bold**;
   - how it feels, in 1–2 plain words, and what that changes compared with now ("calmer, less salesy");
   - one line on what it does for the version as a whole ("now the subhead answers 'do I need an account?'").

   Start with the current wording as the baseline, then list the options:

   > **Subhead now:** Use your email, Google, GitHub or SSO. I will set up your account if you're new. — *feels: personal, odd*
   > **a.** Use your email, Google, GitHub or SSO. **First time? We'll create your account.** — *feels: welcoming, clear.* Speaks to new visitors directly.
   > **b.** …

   Recommend one and say why in one line.
4. When the user picks, call `xaiku_apply_phrase` with the chosen phrase, its emotions and its gene type.
5. Re-read the version with `xaiku_list_variants` and show the **whole version** as it now reads (all parts), so the user sees the edit in place. If the saved text doesn't contain the new phrase, say so plainly and stop editing.

## Red flags

| Thought | Reality |
|---|---|
| "I'll rewrite a whole field to change one phrase" | No — phrase-level editing preserves the analysis on unchanged phrases. Whole-field rewrites are for whole-field problems (see below). |
| "I can generate alternatives myself" | No — xaiku's tool respects voice, gene type, and character limits. Your hand-written alternatives don't. |
| "I'll fix the casing or 'I' → 'we' phrase by phrase" | No. A phrase edit changes one phrase; the rest of the field keeps its old casing. For a whole-field style fix use `xaiku_set_field_text`, or fix the rule (`setting-writing-rules`) and generate again. |
| "I'll apply phrases, then rewrite the same field anyway" | No. Rewriting a field with `xaiku_set_field_text` throws away the phrase work on it. Pick one route per field. |

## Next likely skill

Back to orchestrator routing — often `reading-the-forecast` or another `editing-phrases` call. If the edit was made to fix a phrase AI models misread, run AI reads again (`reading-ai-reads`): the saved reads are about the old copy.
