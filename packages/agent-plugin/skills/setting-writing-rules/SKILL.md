---
name: setting-writing-rules
description: 'Use when the user says how copy in a xaiku experiment or voice must be written (casing, "we" or "I", banned words, spellings, formats), or a version breaks a rule. Not for other writing.'
---

# setting-writing-rules

## Preconditions

- orgId resolved.
- An experiment exists.

## Where writing rules live

Writing rules are a `toolkit`, saved in one of two places. Both are normal choices:

- **On the voice**: every experiment that uses the voice is written with them.
- **On one experiment**: only that experiment.

xaiku starts from its own defaults, applies the voice, then the experiment. **The experiment wins over the voice**, setting by setting. A plan with no voices (`Voice profiles start on Starter.`) keeps its rules on the experiment.

`writingSettings`, returned by `xaiku_get_experiment` and `xaiku_get_voice`, shows the rules in effect. `toolkit` shows only what is saved there.

## How the rules are applied

They apply to everything the AI writes from then on: new versions, and phrase suggestions on existing ones. A wish for one batch only is not a rule: it goes in `direction` (`generating-variants`).

- **xaiku applies these itself:** casing, punctuation, replace rules, and the spelling of the product name, brand names and acronyms.
- **Forbidden words** are checked, and a text that has one is rewritten once. One can still remain, so read the new copy for them.
- **Price format, date format, who is speaking and the style switches** are instructions to the AI. Check the new copy for them too.
- Text the user gives (`xaiku_create_variant`, `xaiku_set_field_text`) is saved as typed, apart from the cleanup they agree to. A forbidden word in it is still saved and comes back in `warnings`: tell the user.

Saved versions keep their text until they are written again, or until the user has the rules applied to them (`editing-phrases`, "Changing many versions at once").

## The rules that change the writing

| Key in `toolkit` | What it does | Example |
|---|---|---|
| `casing.preferred` | `sentence`, `title`, `upper` or `lower`. **Default: `sentence`** (Only the first word capitalised). | `{ casing: { preferred: 'title' } }` |
| `casing.brandExceptions` | Names always spelled exactly as given, as `{ word: exact spelling }`. Changing copy to sentence case (`change_case`) may lowercase a brand name xaiku does not know: add it here. | `{ casing: { brandExceptions: { github: 'GitHub' } } }` |
| `casing.acronyms` | Words always kept in capitals. One that is also a common word (IT, US) keeps the capitals the user typed, but xaiku doesn't add them. | `{ casing: { acronyms: ['SSO', 'API'] } }` |
| `casing.smallWords` | Words Title Case leaves in lowercase. | `{ casing: { smallWords: ['a', 'the', 'of'] } }` |
| `normalization` | Punctuation: `smartQuotes`, `ellipsisStyle` (`unicode` or `dots`), `dashStyle`, `separatorPreference`, `removeDuplicatePunctuation`. | `{ normalization: { dashStyle: '-' } }` |
| `forbidden.terms` | Words and phrases never to use. The default list has 8 clichés (unleash, unlock, dive into, revolutionize, elevate, empower, supercharge, game-changing). | See "Lists replace, they never add" |
| `consistency.productName` | The product is always named exactly like this. | `'Netdata Cloud'` |
| `consistency.priceFormat` | An example price to follow. | `'$9/mo'` |
| `consistency.dateTimeFormat` | An example date to follow. | `'12 Nov 2026'` |
| `replace.rules` | `[{ find, replace }]` pairs, swapped in everything the AI writes. | `[{ find: 'login', replace: 'sign in' }]` |
| `uniqueness.threshold` | The share of words, 0 to 1, that makes two versions near-copies (default 0.8). It counts only when every field reaches it. Clearly different saved feelings, a different number, or a question in only one of them keeps them apart. It guides the writer and sets the check and the `variants_similar` warning. | `{ uniqueness: { threshold: 0.9 } }` |
| `textStyles.person` | Who is speaking: `'i'`, `'we'`, `'third'` or `'none'`. See below. | `{ textStyles: { person: 'third' } }` |
| `textStyles` | The six style switches below. | `{ textStyles: { storytelling: true } }` |

### Lists replace, they never add

`forbidden.terms`, `casing.brandExceptions`, `casing.acronyms`, `casing.smallWords` and `replace.rules` each **replace** the whole list they inherit. To add one entry, read the list in `writingSettings` first, then send the full list plus the new entry. Sending only `['free trial']` as `forbidden.terms` allows the 8 clichés again.

A list set on an experiment no longer follows later changes to the same list on its voice.

### Who is speaking (`toolkit.textStyles.person`)

One of four values. The default is `'we'`.

| Value | In the dashboard | Who speaks |
|---|---|---|
| `'i'` | I | One person: "I check every order." |
| `'we'` | We | The company: "We check every order." |
| `'third'` | Third person | The company is named: "Acme checks every order." |
| `'none'` | Neither | Nobody is named: "Every order, checked." |

Copy may say "you" and "your" to the reader with all four. For `'third'` the writer needs the company's name: if `notes` doesn't have it, ask.

### The six style switches (`toolkit.textStyles`)

| Key | `true` tells the writer | `false` tells the writer | Default |
|---|---|---|---|
| `personalize` | Create personalized content to connect with readers directly. | Use a general tone to address a broader audience. | `true` |
| `storytelling` | Present content as a narrative with characters, setting, and plot. | Present content as a straightforward announcement or argument. | `false` |
| `active` | Write in active voice for clearer, more engaging text. | Write in passive voice for a more formal tone or to emphasize the action over the subject. | `true` |
| `factual` | Base content solely on facts and data. | Include opinions and interpretations to personalize and add perspective. | `true` |
| `simple` | Use simple sentences for clarity and ease of reading. | Use complex sentences to convey detailed and nuanced information. | `true` |
| `concise` | Use concise language that sticks to the essentials. | Use detailed descriptions to provide depth and enrich the narrative. | `true` |

**The defaults write in sentence case, with the company speaking as "we".** That suits most brand copy. Settle who is speaking before the first generation.

## Tools

- `xaiku_get_experiment(orgId, id)`: returns `experiment` (with its `voiceId` and own `toolkit`) and `writingSettings`.
- `xaiku_update_experiment(orgId, id, patch)`: `patch.toolkit` **replaces the experiment's whole saved `toolkit`**; `{}` clears it, so the voice decides again. `patch.voiceId` points the experiment at a voice.
- `xaiku_list_voices(orgId)`: the workspace's voices, with their names and how many experiments use each (`experimentCount`).
- `xaiku_get_voice(orgId, id)`: returns `voice` (with its `toolkit`) and `writingSettings`.
- `xaiku_create_voice(orgId, name, toolkit?)`: creates a voice with its rules.
- `xaiku_update_voice(orgId, id, patch)`: `patch.toolkit` **replaces the voice's whole saved `toolkit`.**

## Flow

1. Read the experiment with `xaiku_get_experiment`: its `voiceId`, its own `toolkit` and `writingSettings`.
2. Ask at most one question about the writing, and only for what the user has not already said: *"Who's speaking: the company as 'we', one person as 'I', the company by its name, or nobody? It's 'we' unless you say otherwise."* If their current copy already shows it, use that and say so instead of asking. Mention that it writes in sentence case unless they prefer Title Case. Add words to avoid or exact spellings only when the user mentions them.
3. Unless the user already said, ask where the rule belongs: *"Just this experiment, or every experiment on 'Brand voice'?"* With no voice yet, offer this experiment or a new voice.
   **Just this experiment** (also when creating a voice fails with `Voice profiles start on Starter.`): merge the change into the experiment's own `toolkit`, send the whole object with `xaiku_update_experiment` and `patch.toolkit`, say it applies to this experiment only, and skip steps 4 to 6, which are about voices.
4. **No voice yet:** ask the user what to call it (never invent a name). Create it with `xaiku_create_voice` and its `toolkit`, attach it with `xaiku_update_experiment` and `patch.voiceId`, then go to step 6.
5. **Existing voice:** say it changes the writing for every experiment that uses it, and say how many experiments use it (`experimentCount` in `xaiku_list_voices`). Once the user agrees, read it with `xaiku_get_voice`, merge only their changes into its `toolkit`, and send the whole object with `xaiku_update_voice`. If this experiment's own `toolkit` sets the same rule, tell the user it still wins here, and offer to take it out.
6. Confirm in plain words: *"Saved to 'Brand voice': speaks as 'we', never says 'free trial'."*
7. Continue with `generating-variants`. If versions already exist, say they keep their old wording. Offer to apply the rules to them (`editing-phrases`), which covers only what "xaiku applies these itself" lists, or to have them written again (`generating-variants`).

## Red flags

| Thought | Reality |
|---|---|
| "I'll send just the setting that changed" | No. `patch.toolkit` replaces the whole saved `toolkit`, on a voice and on an experiment. Read, merge, then send it all. |
| "I'll put the fixed button words in `statics`" | No. `statics` means words every version **must include**. Fixed text is a template part with `editable: false`, and its wording goes in `notes` so the writer knows it. |
| "I'll send only the new banned word" | No. The list replaces the one in effect. Send the full list from `writingSettings` plus the new word. |
| "I'll copy all of `writingSettings` into `toolkit`" | No. Send what is already saved there plus the user's change. Anything else stops following the voice and the defaults. |
| "I'll set `textStyles` at the top level of the voice" | That replaces everything in it: who is speaking and all six switches. Send only what changed in `toolkit.textStyles`; the voice keeps the rest. |
| "The rule is saved, so the new copy follows it" | Check the copy. A forbidden word can remain, and formats, who is speaking and the style switches are only instructions. |
| "I'll name the voice 'Default'" | No. Ask the user for the name. |
| "They don't want 'I', so it must be 'we'" | There are four choices. The company can also be named, or nobody. |

## Next likely skill

`generating-variants`.
