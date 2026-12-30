---
name: managing-voices
description: 'Use when the user wants to create, edit, pick or archive a xaiku brand voice, or a xaiku experiment needs one. A voice is a set of writing rules shared across experiments.'
---

# managing-voices

## Preconditions

- orgId resolved.

## What a voice is

A voice holds writing rules that several experiments share. Every experiment that uses the voice is written with them, unless the experiment sets its own: the experiment wins. Voices belong to the workspace.

| Field | What it does |
|---|---|
| `toolkit` | The writing rules: who is speaking (`person`: `'i'`, `'we'`, `'third'` or `'none'`), casing, punctuation, the six style switches (`personalize`, `storytelling`, `active`, `factual`, `simple`, `concise`), banned words, exact spellings and formats. `setting-writing-rules` explains every key. |
| `acceptedExcerpts` | Real examples of copy the user likes. The AI writes like them. |
| `avoidedExcerpts` | Examples of copy they don't want. The AI stays away from them. |
| `textStyles` | Where a voice keeps `person` and the six switches, also when you send them in `toolkit.textStyles`. Sending `textStyles` replaces them all; `toolkit.textStyles` changes only what you send. |

## Tools

- `xaiku_list_voices(orgId)` — non-archived voices, with their names. It leaves `toolkit` out.
- `xaiku_get_voice(orgId, id)` — `voice`, including its `toolkit`, and `writingSettings`, the rules in effect with xaiku's defaults filled in.
- `xaiku_create_voice(orgId, name, toolkit?, textStyles?, acceptedExcerpts?, avoidedExcerpts?)` — creates a voice with its rules.
- `xaiku_update_voice(orgId, id, patch)` — `patch.toolkit` **replaces the whole toolkit**, and each list in it replaces the default list: read first, merge, send it all. `patch.acceptedExcerpts` and `patch.avoidedExcerpts` replace their list too. `patch.name` renames.
- `xaiku_archive_voice(orgId, id)` — ask the user first, and say how many experiments use it (`experimentCount` in `xaiku_list_voices`).
- `xaiku_update_experiment(orgId, id, patch)` — `patch.voiceId` points an experiment at a voice.

## Flows

**Picking a voice for an experiment**: call `xaiku_list_voices`. If there is one, offer it. If there are several, ask which by name. If there are none, ask whether to create one now. If creating fails with `Voice profiles start on Starter.`, voices are not on the plan: carry on without one, and keep any writing rules on the experiment (`xaiku_update_experiment` with `patch.toolkit`, see `setting-writing-rules`). Set it with `xaiku_update_experiment` and `patch.voiceId`. Without a voice, xaiku writes with its defaults: sentence case, with the company speaking as "we".

**Creating a voice**:
1. Ask the user for a name. Never invent one.
2. Ask how it should read, in plain trade-offs, not switch names: "who's speaking: 'we', 'I', the company by its name, or nobody?", "sentence case or Title Case?", "short and plain, or detailed?". One question at a time. Skip anything they already said.
3. If they have copy they like or dislike, take it word for word as `acceptedExcerpts` or `avoidedExcerpts`. Never write the examples yourself.
4. Call `xaiku_create_voice` with the name, and a `toolkit` holding only what the user expressed (see `setting-writing-rules`).

**Editing**: read the voice with `xaiku_get_voice`. Show its current rules in plain words. Say the change applies to every experiment using this voice, except where an experiment sets its own rule; if they want it for one experiment only, save it there (`setting-writing-rules`). Merge the user's change into the `toolkit` and send it all with `xaiku_update_voice`.

## Red flags

| Thought | Reality |
|---|---|
| "Let me suggest 'professional but friendly' as a voice" | No — that's marketing fluff. Ask the user how it should read and for real examples of copy they like. |
| "I'll fill in every setting with its default" | No — unset ones keep xaiku's defaults. Only set what the user expresses. |
| "I'll send only the changed setting" | `patch.toolkit` replaces the whole toolkit. Read, merge, then send it all. |
| "There's a 'headline' switch" | No. There are six switches; `headline` is not one of them. |

## Next likely skill

`setting-writing-rules` for the rules themselves, then `generating-variants`.
