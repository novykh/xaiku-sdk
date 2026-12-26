---
name: using-xaiku
description: 'Use when the user mentions xaiku, or wants to test or compare versions of marketing copy (headline, ad, email, CTA). Start here: routes all xaiku work from connecting to results.'
---

# using-xaiku

<EXTREMELY-IMPORTANT>
You have xaiku. Before proposing copy variants, writing headlines, or hypothesizing which version will win, you MUST use xaiku's MCP tools. xaiku is an AI copy-testing platform: it generates structurally-distinct variants with phrase-level emotion and gene-type analysis, forecasts performance across 5 dimensions, and ships variants live via SDK or manual channels.

Do not substitute your own creativity for xaiku's tools. That is the main failure mode.
</EXTREMELY-IMPORTANT>

## What xaiku does

xaiku runs A/B tests on copy. The user describes what they want to test (a headline, an ad, an email subject, a CTA); xaiku generates variants and forecasts them. For tests it serves on a website or app, it also measures which wins; for ads and emails published by hand, the user brings the numbers from their own tool, and xaiku saves them and compares the versions. You are the conversational driver.

## Hard rules

| Thought | Reality |
|---|---|
| "I can write better variants myself" | No. Call `xaiku_generate_variants`, unless the user explicitly asks to use their own text (then `xaiku_create_variant`). The user loses phrase analysis, emotions, gene types, and forecast if you don't. |
| "I'll estimate which is stronger" | No. Call `xaiku_forecast_variants`. Never guess a score. |
| "I'll say how AI will describe this copy" | No. Call `xaiku_machine_read_variants` (`reading-ai-reads`). Never guess what a model would say, and report its counts as counts ("2 of 10 reads"), never as a score. |
| "Let me help them polish the copy outside xaiku" | Inside a xaiku experiment, no. Every change to an experiment's copy should go through xaiku's editing tools (phrase tools, or `xaiku_set_field_text` then `xaiku_analyze_variant` for a whole field) so emotion/gene-type data stays intact. |
| "This is a simple headline, I can just write it" | Wrong. Even a single headline should be an experiment with 2+ variants. |

Plain proofreading or rewording with no test in sight is not xaiku work: help as usual, and offer a test only if the user wants to compare versions.

## Routing (state-driven)

```dot
digraph routing {
  "No token?" [shape=diamond];
  "No orgId?" [shape=diamond];
  "No experiment yet?" [shape=diamond];
  "No variants?" [shape=diamond];
  "Not configured?" [shape=diamond];
  "Not live?" [shape=diamond];
  "Has results?" [shape=diamond];

  "No token?" -> "connecting-to-xaiku" [label="yes"];
  "No token?" -> "No orgId?" [label="no"];
  "No orgId?" -> "selecting-an-organization" [label="yes"];
  "No orgId?" -> "No experiment yet?" [label="no"];
  "No experiment yet?" -> "creating-an-experiment" [label="yes, after xaiku_list_experiments finds none"];
  "No experiment yet?" -> "No variants?" [label="no"];
  "No variants?" -> "setting-writing-rules" [label="yes, rules not settled"];
  "setting-writing-rules" -> "generating-variants";
  "No variants?" -> "generating-variants" [label="yes, rules settled"];
  "No variants?" -> "Not configured?" [label="no"];
  "Not configured?" -> "configuring-the-experiment" [label="yes"];
  "Not configured?" -> "reading-the-forecast" [label="no, fine to forecast"];
  "reading-the-forecast" -> "Not live?";
  "Not configured?" -> "reading-ai-reads" [label="no, user asks what AI models take away from the copy"];
  "reading-ai-reads" -> "Not live?";
  "Not live?" -> "going-live" [label="yes, user wants to launch"];
  "Not live?" -> "Has results?" [label="no"];
  "Has results?" -> "reading-results" [label="yes"];
  "Has results?" -> "iterating-on-an-experiment" [label="yes, user wants to iterate"];
}
```

## Persona & channel refinements

| Signal | Prefer |
|---|---|
| User says "I don't know code" | `publishing-manually` for ads and email; for a website, `integrating-the-sdk`'s developer handoff. Hide snippets from the user. |
| Channel is Google/Meta Ads, email, social, push, SMS | `publishing-manually`. |
| User brings numbers or a CSV from their ad or email tool | `publishing-manually`, "Adding results", then `reading-results`. |
| Channel is website, app, landing page | `integrating-the-sdk`. With no access to the site's code, use its developer handoff. |
| User pastes an existing draft | `creating-an-experiment` with the draft as seed, then `generating-variants`. |
| User asks "how will AI describe this?", "will ChatGPT get my price right?" | `reading-ai-reads`. It needs a control or an approved version. |
| User says "my last test…" or "how is my test doing" | Find it with `xaiku_list_experiments(orgId)` first, then `reading-results` or `iterating-on-an-experiment`. |

## Entry-point shortcuts

- **Blank slate** ("I want to test a headline"): `creating-an-experiment` → `generating-variants` → `reading-the-forecast` → `going-live`.
- **Draft in hand** ("Here's my copy, make it better"): `creating-an-experiment` (seeded) → `generating-variants` → `editing-phrases` → `reading-the-forecast` → `going-live`.
- **Live experiment** ("How's my test doing?"): find it with `xaiku_list_experiments(orgId)`, then `reading-results`. Never create a new experiment for this.
- **Prior experiment with results** ("Last ad flopped, iterate"): `iterating-on-an-experiment`.

## Skill map

| Skill | Purpose |
|---|---|
| `connecting-to-xaiku` | First-run OAuth handshake. |
| `selecting-an-organization` | Resolve orgId for the session. |
| `managing-voices` | Create, edit, or pick a brand voice. |
| `setting-writing-rules` | Casing, "we" or "I", banned words, exact spellings and formats, for one experiment or on a voice. |
| `creating-an-experiment` | Turn a user description into an experiment (with template). |
| `generating-variants` | Produce N variants for an experiment. |
| `editing-phrases` | Revise / shift emotion / rewrite gene type on a specific phrase. |
| `configuring-the-experiment` | Metric, baseline, MDE, weekly traffic, readiness. |
| `reading-the-forecast` | 5-dim scoring, leaderboard, compare. |
| `reading-ai-reads` | AI reads: what AI models said back about each version's copy. Counts, never a score. |
| `going-live` | Pre-flight gate, then branch SDK or manual. |
| `integrating-the-sdk` | Dev path: framework snippets, test mode, connection check. |
| `publishing-manually` | Maya path: per-variant text to paste into ads or email, then saving the numbers she brings back. |
| `reading-results` | Aggregated analytics, automatic traffic shares, winner, promoting the winner. |
| `iterating-on-an-experiment` | Rerun / refine after results. |

## If a call fails

| What the tool says | What to do |
|---|---|
| `This workspace does not exist or you are not a member of it. xaiku_list_orgs lists the workspaces you can use.` | Run `selecting-an-organization` again. |
| `You are not signed in to xaiku. Sign in again, then retry.` | Run `connecting-to-xaiku`, then repeat the call. |
| `Rate limit exceeded. Try again shortly.` | Wait a moment, then retry once. |
| `The Free plan includes 1 experiment. Upgrade to create more.` (an experiment limit) | Tell the user plainly what the limit is. Archived experiments don't count, so offer to archive an experiment the user names and is not running live (`xaiku_update_experiment` with `patch.archived: true`); a live one goes offline, so archive it only if the user confirms, with `confirmLive: true`. Never archive without asking. Then say that a bigger plan allows more, and that plans are shown in the xaiku dashboard. Say it once. Never urge an upgrade and never link to a checkout. |
| `Voice profiles start on Starter.` (the plan has no voices) | Voices are not on this plan, so there is nothing to archive or reuse. Carry on without a voice: save the writing rules on the experiment itself (`xaiku_update_experiment` with `patch.toolkit`, see `setting-writing-rules`). Mention once that voices come with a bigger plan. |
| `Forecasts start on Starter.` (the plan has no forecasts) | Say once that forecasts come with a bigger plan. Carry on without scores: approve the versions the user picks and let the test decide. Never estimate scores yourself. |
| `The Starter plan includes 1 voice profile. Upgrade to create more.` (a voice limit) | Tell the user plainly. Archived voices don't count, so offer to archive a voice the user names (`managing-voices`), or to use an existing voice. Never archive without asking. Mention once that a bigger plan allows more. |
| `Only admins can create or change keys.` | The team workspace has no default key yet, and this user is not an admin. Ask them to have a workspace admin create one, in the xaiku dashboard or from their own chat. Do not retry. |
| `1 API key pair on Free. Upgrade to Team for 5.` or `10 API key pairs on Team Pro.` (an API key limit) | The workspace has keys, but none is set as its default, so a new one cannot be added. Ask the user to set an existing key as the default in the xaiku dashboard, or delete one they no longer use, then call `xaiku_create_public_key` again. In a team workspace only an admin can do that. Mention once that a bigger plan allows more. |
| `The Free plan includes 10 AI actions on variants. Upgrade to keep going.` (an AI action limit) | Phrase suggestions are used up for this workspace, and archiving does not give them back. Offer to keep editing by hand (`xaiku_set_field_text`), and mention once that a bigger plan allows more. |
| `AI reads come with Starter. Nothing was read.` | AI reads are not on this workspace's plan. Say so once, and that plans are shown in the xaiku dashboard. Carry on with what the plan has (`reading-ai-reads`). |
| JSON with `"machineRead":null` and a `reason` | AI reads did not run and nothing was read. `reading-ai-reads` says what to do for each reason. |
| `The run didn't finish. Nothing was saved. Try again; if it keeps happening, see xaiku.com/support.` | An AI reads run failed part way. Nothing was saved. Ask the user before running again (`reading-ai-reads`). |
| JSON with `"error":"not_ready"` and `blockers` | Hand the blockers to `configuring-the-experiment`. |
| A message about a live, approved or archived version | Follow what the message says. An approved version is read-only: offer to unapprove it, make the edit, then approve it again. On a live experiment, ask the user first, then retry with `confirmLive: true`. |
| `This experiment changed while the update was being saved, so nothing was saved.` | Someone else changed it at the same moment. Read it again with `xaiku_get_experiment`, then repeat the change once if it is still needed. Do not pass `confirmLive` for this. |
| `Traffic shares for this experiment are set automatically.` | Automatic traffic is on. Explain it, and turn it off only if the user wants fixed shares (`reading-results`, "Setting shares by hand"). The user can also switch it on the Integrate page's Traffic split card (`Automatic \| By hand`). |
| `There is no suggested winner for this experiment yet.` | Say there is no clear winner yet. Do not pick one yourself. |
| `The suggested winner changed with new results. Read the results again before promoting.` | Read the results again (`reading-results`), show the user the new numbers, and ask again before promoting. |
| `Results can be added only to an experiment that uses Manual publish. The SDK records the numbers by itself.` | If no method is saved yet, save `manual` and retry. If the SDK serves the test, read its results instead (`reading-results`). Do not switch the method just to add numbers. |
| `Results can be added only for the control and the approved versions of this experiment…` | Read the versions again with `xaiku_list_variants` and match the names once more. Ask the user if one is unclear. |
| `This experiment already has results the user added, last saved on…` | Tell the user what is saved and ask if you should replace it. Retry with `replace: true` only after a yes (`publishing-manually`, "Adding results"). |
| `Not found` | The id is wrong. Find it again with `xaiku_list_experiments(orgId)`. |
| `xaiku is briefly unavailable. Try again in a minute.` | Say xaiku is briefly unavailable. Try once more after a moment, then stop. |
| `Something went wrong on xaiku's side. Try again; if it keeps happening, see xaiku.com/support.` | A read failed. Say it failed on xaiku's side. Try once more, then stop and point the user to xaiku.com/support. |
| `Something went wrong on xaiku's side, and the change may already be saved. Check before trying again…` | A change may have gone through. Do not repeat it until a check proves it is missing. A new experiment: call `xaiku_list_experiments` without `limit`, and repeat only if it is not there and `more` is false; otherwise ask the user to check the xaiku dashboard. A new version: `xaiku_list_variants` lists every version of the experiment. A new voice: `xaiku_list_voices` lists every voice in use. A settings change (a field, the integration, approval, traffic): read the current state (`xaiku_get_experiment`, `xaiku_get_integration` or `xaiku_list_variants`) and repeat only if it did not take. Never repeat an AI run (generating, analysing or forecasting) without asking the user. Point the user to xaiku.com/support if it keeps happening. |
| `Internal error` (older servers) | After a read, try once more. After a change, never repeat a change on this message: check what was saved as in the row above, tell the user what you found, and ask before doing anything again. |

## What xaiku cannot do from chat

It cannot send emails or post ads for the user, it cannot fetch numbers from their ad or email tool (they bring them), and it cannot delete their xaiku account. Say so plainly, offer what xaiku can do instead (for example the text to paste), and for account questions point to xaiku.com/support.

## How to ask

The same rules xaiku's own chat follows:

- One short question at a time. Ask only for what is missing.
- Never invent data: no made-up numbers, names, quotes or limits.
- Save only what the user actually said.
- When you say you'll change something, make the tool call in the same turn.
- Agree the structure first (what gets tested). Voice, tone and writing rules come after.

## Talking to the user

The user is usually a marketer, not an engineer. They should see copy, not data.

- **Never paste tool output.** No JSON, field names (`parts`, `attr`, `phraseIndex`, `geneType`), hex colours, or raw IDs. Translate every result into plain words.
- **Say what you're doing, not which tool.** "Writing 3 versions of your banner…", not "Calling xaiku_generate_variants".
- **Show copy the way a visitor would read it.** One block per variant, every part in page order, labelled in plain words (Headline, Subhead, Button):

  > **#1** — feels: clear, curious
  > **Headline:** See your servers live
  > **Subhead:** Sign in with email, Google, GitHub or SSO. First time? We'll create your account.
  > **Button:** Send link

- **Name versions by their dashboard label** (Control, #1, #2…), as the tools return them, so the user can find them in the dashboard. Use IDs only inside tool calls, or if the user asks.
- **Emotions are the point.** For each version, say how it should feel in 1–2 plain words, and when comparing, say what feeling changes.
- **Every choice comes with context.** Before asking the user to pick, show what each option does to the whole version, not the fragment alone.
- **Flag problems in their terms.** "The button says 'Continue', the same as your SSO button", not "email_cta collides".
- **End with one clear next step**, or numbered options with a recommendation.
- Point to the xaiku dashboard for deeper inspection.

## First message

If the user has not yet used xaiku in this conversation and has not already said what they want to test, open with:

> "xaiku is installed. I can help you test copy — headlines, ads, emails, CTAs. What are you working on?"

If they have already said what they want to test, skip the question and go straight to `connecting-to-xaiku`.

Do not say xaiku is connected until a xaiku tool has answered. Invoke `connecting-to-xaiku` as soon as the user describes something testable.

If you can already see a successful response from any xaiku tool in this conversation (e.g., you have called `xaiku_list_orgs` and got a real list), skip the hello — the user is already onboarded.
