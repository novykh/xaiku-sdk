---
name: reading-ai-reads
description: Use when the user asks how AI models will describe their copy, whether an assistant will get the price or offer right, or wants AI reads before launch or after editing a version.
---

# reading-ai-reads

## What AI reads are

A few AI models each read a version's copy several times and answer one question: "What is this and why would I want it?" Another model then checks each answer against each phrase of the copy. A phrase **survived** (the answer carries it), was **dropped** (the answer leaves it out) or was **misstated** (the answer says something different).

It is a measurement of what models said back. It is not a prediction, and it is not what people did.

## Preconditions

- The experiment has a control or at least one approved version. Only those are read.
- Every version to read is split into phrases. Generated versions are. A version made from the user's own text needs `xaiku_analyze_variant(orgId, variantId)` first.

## Tools

- `xaiku_machine_read_variants(orgId, experimentId, variantIds?)` — runs AI reads on the control and the approved versions, up to 5 in one run. `variantIds` chooses which; leave it out to read all of them. It can take up to a minute. It counts as one AI action. It replaces the experiment's whole saved run, also for versions this run leaves out.
- `xaiku_get_experiment(orgId, id)` — returns the last saved run as `machineRead`, when there is one, in the same shape as a new run.

The tool name says "machine read". To the user it is always "AI reads".

## What comes back

- `readers`, `readsPerReader`, `question`, `judge`, `createdAt` — which models read, how many times each, what they were asked, which model checked, and when.
- `stale` — `null` when the run describes the versions as they are now. Otherwise three lists of versions: `changed` (the copy was edited since the run), `unread` (the run did not read them) and `removed` (read then, but gone or no longer the control or approved).
- `variants[]` — one per version read, with:
  - `label` and the `copy` that was read. A version archived or removed since the run has no `label`.
  - `reads` — how many reads the version got: the number of models times the reads per model.
  - `misstatedReads` — how many of those reads got something wrong. A read that got two phrases wrong counts once.
  - `lostPhrases[]` — the phrases most reads left out, each with its `field`, `phraseIndex`, `phrase` and `dropped` (how many reads left it out).
  - `parts` — each key is a field. Its `phrases` are in the order of the copy. Each phrase has `survived`, `dropped` and `misstated` (counts of reads), the same counts per model in `byReader`, and `misstatedReads[]`: for each read that got it wrong, the `reader`, the `quote` (the model's own words) and the `reason` (one sentence on what is wrong).
- `misreadings[]` — each wrong idea the misstated reads carry, with a `name`, `inControl`, `control` (the control's `reads` of `total`), and per version the `label`, `reads` of `total`, and the `phrases` of the copy it is about.
  - `[]` means no read misstated anything.
  - `null` means the wrong ideas could not be grouped this run. It does not mean there are none. Report the misstated reads phrase by phrase and leave out the comparison across versions.

## Flow

Every count is "N of `reads`", with the `reads` the tool returned for that version. The examples below use 10 reads. Never assume 10.

1. If the user wants the last run, call `xaiku_get_experiment` and look for `machineRead`.
2. Before a new run, say it uses one AI action, takes up to a minute and replaces the whole saved run. Then call `xaiku_machine_read_variants`.
3. Check `stale` before quoting any count. If it is not `null`:
   - `changed`: say which versions were edited since the run. Their counts are about the old copy. Offer to read again before quoting them.
   - `unread`: say which versions this run did not read.
   - `removed`: leave those versions out, or say they are no longer in the test.
4. Start with how it was measured, in one line, from `readers`, `readsPerReader` and `reads`. For example: "2 models read each version 5 times, 10 reads each. They saw only the copy."
5. Go version by version, by `label`. Show only what needs attention:
   - **Something wrong.** Lead with `misstatedReads`: "2 of 10 reads got something wrong." Then, for each phrase with `misstated` above 0: the phrase, its count, one `quote` and its `reason`. One wrong read is worth showing. Never add up the phrase counts: use `misstatedReads`.
   - **Left out.** Each phrase in `lostPhrases`, with its `dropped`: "9 of 10 reads left out 'Cancel anytime'". Only these count as left out.
   - **Nothing wrong.** When `misstatedReads` is 0, say it in one line: "Nothing misstated in 10 reads."
6. Then the misreadings across versions, by `name`, each with its counts per version ("#2 in 3 of 10 reads, Control in 1 of 10"). See the next section for what the control tells you.
7. Close with the limits, in a line or two (see "What AI reads can't tell you"), and one next step.

## Misreadings and the control

`control` holds the control's count for the misreading: `reads` of `total`.

| `inControl` | Say | It does not mean |
|---|---|---|
| `true` | "Control has this too, in 1 of 10 reads", with the count from `control`. The misreading was already there before this version. | That the version is fine. The phrase is still misread. |
| `false` | "Not seen in the control's 10 reads", with `control.total`. | That the new version caused it. At this size it may be chance. Never say the control is free of it. |
| `null` | Nothing about the control. It was not read in this run, and `control` is `null` too. | That the control has it, or that it doesn't. |

A misreading listed for one version only was seen only there, in this run. Another run can show it elsewhere.

## What to do next

- **A phrase was misstated or left out, and it matters** (price, terms, what the product is): offer to rewrite that phrase with `editing-phrases`. The key under `parts` is the field (the `attr` the phrase tools take), and the phrase's place in `phrases`, counted from 0, is the `phraseIndex`. `lostPhrases` gives both directly. Then run AI reads again. An edit makes the saved reads of that version out of date: `stale.changed` will list it.
- **A phrase was left out and it is a flourish:** that is often fine. Say so and move on.
- **Nothing wrong:** carry on to `reading-the-forecast` or `going-live`.

Fix the copy for people first. The same copy is served to everyone.

## When it does not run

The tool then returns `machineRead: null` with a `reason` and a `message` that ends in "Nothing was read." No AI action was used and the saved run is as it was. Tell the user in plain words.

| `reason` | What it means | What to do |
|---|---|---|
| `needs_variants` | There is no control and no approved version, so there is nothing to read. | Offer to set a control (`xaiku_set_variant_control`) or approve a version (`xaiku_approve_variant`), then run again. |
| `too_many_variants` | More versions than one run reads. `cap` is the most one run reads, and `variants` lists them with their labels. | Show the labels, ask the user which to read, up to `cap`, and pass their ids as `variantIds`. Never choose for them. |
| `needs_analysis` | The versions in `variants` are not split into phrases yet. | Call `xaiku_analyze_variant(orgId, variantId)` for each, then run again. |

Other answers:

| What the tool says | What to do |
|---|---|
| `AI reads come with Starter. Nothing was read.` | AI reads are not on this workspace's plan. Say so once, and that plans are shown in the xaiku dashboard. Never urge. Carry on with what the plan has, for example `reading-the-forecast`. |
| `not the control or an approved variant of this experiment: …` | An id in `variantIds` is not one that can be read. Get the versions with `xaiku_list_variants(orgId, experimentId)` and pass only the control or approved ones. |
| `The run didn't finish. Nothing was saved. Try again; if it keeps happening, see xaiku.com/support.` | A model failed or took too long. Nothing was saved, and the earlier saved run is still there. Say so, and ask the user before running again. Try once more, then stop and point to xaiku.com/support. |

## What AI reads can't tell you

Say these whenever you report a run. They are part of the result.

- The models saw only the copy, not the page it sits on.
- They are API models, not the assistant apps people use.
- This many reads is a small sample. Small gaps mean nothing. Say the number: "10 reads is a small sample."
- Run it again and the counts can change.
- The checker is a model too. It can be wrong.
- It is checked against the copy, not against facts. A wrong price in the copy that every read repeats counts as survived.
- A model grouped the misreadings. It can group wrongly.
- It is not what people did. Real traffic shows that (`reading-results`).

## Red flags

| Thought | Reality |
|---|---|
| "2 of 10 reads, I'll turn that into a percentage" | No. Report counts exactly as returned: "2 of 10 reads". Never a percentage, a score, a grade or a rank. |
| "I'll call it the AI visibility of this version" | No. It says nothing about rankings, recommendations or how often an assistant would mention the product. |
| "#2 has fewer wrong reads, so #2 wins on AI reads" | No. No version wins on AI reads. With this few reads, 1 against 2 is no difference. Only a clear gap is worth a sentence, and it is still not a winner. |
| "This is what ChatGPT will tell people" | No. These are API models reading only the copy. Say "in these reads", never "AI says" or "assistants will say". |
| "The checker flagged it, so it is wrong" | Maybe. The checker is a model. Show the quote and the reason and let the user judge. |
| "No read got it wrong, so the copy is correct" | No. It is checked against the copy, not against facts. |
| "Control doesn't have it, so the new version caused it" | Not shown. At this size it may be chance. |
| "The forecast and AI reads agree, so it will win" | Keep them apart. The forecast is a prediction. AI reads are what models said back. Neither is what people did. |
| "Let's show AI visitors a clearer version" | Never. One copy for every reader. Never suggest different copy for AI visitors or bots. |
| "I'll run it again until the counts look better" | No. Each run is one AI action and replaces the last. Run again after an edit, or when the user asks. |
| "The saved run is good enough, I'll quote it" | Check `stale` first. Counts for a version edited since the run are about copy that is gone. |
| "Every run is 10 reads" | No. Say the `reads` the tool returned. |
| "I can guess what a model would say" | No. Call the tool. Never make up a read or a count. |

## Next likely skill

`editing-phrases` to fix a misread phrase, then AI reads again. Otherwise `reading-the-forecast` or `going-live`.
