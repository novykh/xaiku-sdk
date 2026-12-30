---
name: creating-an-experiment
description: 'Use when the user clearly asks to test or compare versions of marketing copy (headline, ad, email subject, CTA) and has no xaiku experiment for it yet. Not for writing copy with no test.'
---

# creating-an-experiment

## Preconditions

- orgId resolved.

The voice and writing rules come after the structure is agreed, as in xaiku's own chat.

## What to extract

Before calling `xaiku_create_experiment`, you must extract a **template**. A template is
`{ name, parts: [...] }`, where each part describes one piece of the copy:

| Key | Required | Meaning |
|---|---|---|
| `id` | yes | stable identifier, snake_case |
| `role` | yes | what the part does: `badge`, `mainText`, `emphasisText`, `subText`, `icon`, `divider`, `image`, `cta`, `meta` |
| `kind` | yes | how it renders: `text`, `icon`, `divider`, `image`, `cta` |
| `editable` | yes | `true` if variants may rewrite it; `false` pins it as fixed context |
| `maxLength` | for buttons, and wherever "Character limits" has a number | character limit — positive integer |

Only `editable: true` parts get rewritten during generation. Mark the surrounding
fixed copy `editable: false` so it stays as it is. The writer does not see those parts, so
also put their text in `notes` ("The button says Start free"), or a new headline can repeat it.

**Examples:**

- Google Ads headline → `{ id: 'headline', role: 'mainText', kind: 'text', editable: true, maxLength: 30 }`
- Facebook ad → `{ id: 'headline', role: 'mainText', kind: 'text', editable: true, maxLength: 27 }` and `{ id: 'post_text', role: 'subText', kind: 'text', editable: true, maxLength: 150 }`
- Landing hero with a 40-character headline and the button "Start free" → `{ id: 'headline', role: 'mainText', kind: 'text', editable: true, maxLength: 55 }`, `{ id: 'cta', role: 'cta', kind: 'cta', editable: true, maxLength: 20 }`
- Email subject → `{ id: 'subject', role: 'mainText', kind: 'text', editable: true }`

## Character limits

| Where | Limit | Kind |
|---|---|---|
| Google search ad | headline 30, description 90, path 15 | Hard: longer text is not accepted. |
| X post | 280 | Hard. |
| LinkedIn single image ad | headline 70, intro 150 | Advice: longer may be cut off. Hard stop at 200 and 3000. |
| Meta feed ad | headline 27, primary text 150 | Advice. |
| Meta stories ad | headline 40, primary text 125 | Advice. |
| SMS | 160, or 70 with an emoji | Advice: longer goes out as more than one message. |
| Website or app text | the current text's length plus 20%, rounded up, or plus 15 characters when that is more | Keeps the layout. With no current text, leave it without a limit. |
| Button, on any channel | 20, or the current label's length plus 20%, rounded up, when that is more | Always set one. |
| Email, push, anything else | none | Ask if they have a limit. Never invent one. |

A user may go past advice, never past a hard limit. If the result of `xaiku_create_experiment` warns that a part has no limit, agree on one with the user and save it with `xaiku_update_experiment`. `patch.template` replaces the whole template, so send every part.

## Fields

`xaiku_create_experiment` takes these. Fill only what the user said or what you read from their page; never invent a value.

| Field | What xaiku does with it |
|---|---|
| `name` | Required. The name shown in the dashboard. |
| `template` | Required. The parts above. |
| `channel` | One of `web`, `app`, `email`, `social`, `ads`, `sms`, `push`, `other`. |
| `notes` | The brief the writer reads as context. Put the current copy here, the facts that may be claimed, and what must not be said. Only what holds for the whole test: a request for one batch goes in `direction` (`generating-variants`). The current copy in `notes` is for the writer to read; that does not make it the control. |
| `intent` | The goal, for example "more sign-ups from first-time visitors". |
| `tone` | How it should sound, in the user's words. |
| `audience` | Who reads it. |
| `brandVoice` | Free-text description of the brand's voice. |
| `keywords` | Words the writer works in where they fit. |
| `statics` | Words or phrases **every version must include**. This is not for fixed text; fixed text is a template part with `editable: false`. |
| `variants` | How many versions the experiment holds. |
| `description` | Stored for the dashboard only. The writer does not read it, so put anything the writer needs in `notes`. |

Writing rules (who is speaking, casing, banned words, exact spellings) go in `toolkit`, for this experiment only, or on a voice that several experiments share. Settle them after the structure: see `setting-writing-rules`.

## Optional but recommended: classify the channel

Map the user's brief onto one of `web | app | email | social | ads | sms | push | other`.
This drives how the user later integrates the variants — `web` and `app` lead with the
SDK, everything else leads with manual publish. If you can't tell, omit it: the system
defaults to manual-primary with the SDK still one click away.

## Tools

- `xaiku_create_experiment(orgId, name, template, channel?, notes?, intent?, tone?, audience?, brandVoice?, keywords?, statics?, variants?, voiceId?, toolkit?, samplePlan?, description?)` — returns the new experiment. See Fields.
- `xaiku_update_experiment(orgId, id, patch)` — changes any field later, or archives an experiment with `patch.archived: true`.

## Flow

1. If the user gave a page, URL, screenshot or pasted copy, read it with your own tools first. Build parts only from what is visible there, in page order. Never add a part that is not on the page (no invented button or badge). Put the current copy in `notes`.
2. Ask **one short question at a time**, and only for what is still missing. Ask where it runs (the channel) first if you cannot tell. Do not ask about tone or voice until the structure is agreed.
3. Infer the parts, and set their limits from "Character limits".
4. Propose the name and template in one message, with every limit and with fixed parts marked as fixed. Say whether a limit is the platform's rule or advice: *"I'll create 'Summer sale Google Ads' with one part that gets rewritten, the headline (30 characters, Google's limit). OK?"*
5. On approval, call `xaiku_create_experiment`. Then give the user the link: `https://xaiku.com/dashboard/{slug}/experiments/{experimentId}`. `{slug}` is the workspace's `slug` from `xaiku_list_orgs` (`personal` for the personal workspace), not its id. `test` in the result shows there is no control yet. If the user wants their current copy as the control, add it with `xaiku_create_variant` and `control: true`.
6. If the user rejects the proposal, propose again with their correction applied. Don't only apologise, and don't ask which parts to keep.
7. Hand off to `setting-writing-rules` (settles who is speaking and other rules, for this experiment or on a voice), then `generating-variants`.

## Red flags

| Thought | Reality |
|---|---|
| "I'll create the experiment without asking" | No — confirm the template first. Wrong part structure means useless variants. |
| "I'll leave the limits out" | A long button breaks the page, and an ad that is too long is not accepted. Set them from "Character limits" and show them. |
| "Parts should be detailed (e.g., 'opening_hook', 'value_prop', 'cta_urgency')" | No — stay platform-accurate. If Google Ads says "Headline," the part is `headline`. |
| "I'll send a `fields` array like the old docs showed" | Rejected by the server. The template shape is `parts`, and every part needs `role`, `kind` and `editable`. |
| "Everything should be `editable: true`" | Only if variants really should rewrite it. Fixed surrounding copy belongs in the template as `editable: false`. |
| "The fixed button labels go in `statics`" | No. `statics` forces those words into every version. Fixed labels are `editable: false` parts. |
| "The plan limit stops me, so I'll archive an old experiment" | Only with the user's go-ahead. The limit counts experiments that have a template and are not archived, so archiving one the user names frees the slot (`xaiku_update_experiment` with `patch.archived: true`). Archiving a live experiment stops showing it to visitors: offer one that is not live, and archive a live one only if the user confirms, with `confirmLive: true`. |
| "I'll ask everything up front" | No. One short question at a time, only for what is missing. |

## Next likely skill

`setting-writing-rules`, then `generating-variants`.
