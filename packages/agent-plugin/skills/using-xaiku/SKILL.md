---
name: using-xaiku
description: 'Use when the user mentions xaiku, or clearly asks to test or compare versions of marketing copy (A/B test a headline, ad, email or button). Not for writing or editing copy with no test.'
---

# using-xaiku

## When to start

Start xaiku only when the user:

- names xaiku,
- clearly asks to test or compare versions of marketing copy ("A/B test this headline", "split test two buttons"), or
- asks about a copy test they run.

Stay out of everything else, and do not bring up xaiku there:

- Writing, shortening or translating copy, even a headline or an ad. Plain proofreading or rewording with no test in sight is not xaiku work.
- Software tests, code, product launches, statistics questions, or signing in to anything else.

If you are not sure, do not start. Do what the user asked. When the answer depends on it, ask one short question, such as "Do you mean a copy test?". If they say no, do not raise it again.

## What xaiku does

xaiku runs A/B tests on copy. The user describes what they want to test (a headline, an ad, an email subject, a CTA); xaiku generates variants and forecasts them. For tests it serves on a website or app, it also measures which wins; for ads and emails published by hand, the user brings the numbers from their own tool, and xaiku saves them and compares the versions. You are the conversational driver.

## Inside a xaiku test

Once the user wants a xaiku test, these hold:

| Thought | Reality |
|---|---|
| "I can write better variants myself" | No. xaiku writes them (`xaiku_generate_variants`), and never save your own drafts as versions. A sample line that shows what you mean is fine. The user's own text goes in as they gave it, when they ask (`xaiku_create_variant`). |
| "I'll estimate which is stronger" | No. Call `xaiku_forecast_variants`. Never guess a score. |
| "I'll say how AI will describe this copy" | No. Call `xaiku_machine_read_variants` (`reading-ai-reads`). Never guess what a model would say, and report its counts as counts ("2 of 10 reads"), never as a score. |
| "These two share a lot, so I should change one" | Versions of one test keep the same offer, facts and action, and differ in feeling, wording or reason to care. Get xaiku's comparison before you say anything about likeness (`editing-phrases`, "Comparing versions"). |
| "Let me help them polish the copy outside xaiku" | Inside a xaiku experiment, no. Every change goes through xaiku's editing tools (`editing-phrases`), so each phrase keeps its feelings. |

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
| User pastes a draft they want to test | `creating-an-experiment` with the draft as seed, then `generating-variants`. |
| User asks "how will AI describe this?", "will ChatGPT get my price right?" | `reading-ai-reads`. It needs a control or an approved version. |
| User wants to change the wording of a version that has results | Suggest a new version (`editing-phrases`, "A version that has results"). |
| User wants to stop or pause a live test | `going-live`, "Stopping a test". |
| User says "my last test…" or "how is my test doing" | Find it with `xaiku_list_experiments(orgId)` first, then `reading-results` or `iterating-on-an-experiment`. |

## Entry-point shortcuts

- **Blank slate** ("I want to test a headline"): `creating-an-experiment` → `generating-variants` → `reading-the-forecast` → `going-live`.
- **Draft in hand** ("Here's my headline, test it against new versions"): `creating-an-experiment` (seeded) → `generating-variants` → `editing-phrases` → `reading-the-forecast` → `going-live`.
- **Live experiment** ("How's my test doing?"): find it with `xaiku_list_experiments(orgId)`, then `reading-results`. Never create a new experiment for this.
- **Prior experiment with results** ("Last ad flopped, iterate"): `iterating-on-an-experiment`.

## Skill map

| Skill | Purpose |
|---|---|
| `connecting-to-xaiku` | First-run OAuth handshake. |
| `selecting-an-organization` | Resolve orgId for the session. |
| `managing-voices` | Create, edit, or pick a brand voice. |
| `setting-writing-rules` | Who is speaking, casing, banned words, exact spellings and formats, for one experiment or on a voice. |
| `creating-an-experiment` | Turn a user description into an experiment (with template). |
| `generating-variants` | Have versions written, add the user's own, replace, shortlist, approve, set the control. |
| `editing-phrases` | Change a phrase, a feeling or a whole part, make one change across versions, run checks, use saved snippets. |
| `configuring-the-experiment` | Metric, baseline, MDE, weekly traffic, readiness. |
| `reading-the-forecast` | 5-dim scoring, leaderboard, compare. |
| `reading-ai-reads` | AI reads: what AI models said back about each version's copy. Counts, never a score. |
| `going-live` | Pre-flight gate, then branch SDK or manual. Also stopping a live test. |
| `integrating-the-sdk` | Dev path: framework snippets, test mode, connection check. |
| `publishing-manually` | Maya path: per-variant text to paste into ads or email, then saving, correcting or removing the numbers she brings back. |
| `reading-results` | Who is ahead, whether there is a winner and why not, automatic traffic, promoting the winner. |
| `iterating-on-an-experiment` | Rerun / refine after results. |

## If a call fails

Many refusals say what to do next. Follow them, and ask the user before you retry with a `confirm…` or `replace` argument. For promoting, see `reading-results`; for stopping a test, `going-live`; for results the user added, `publishing-manually`. The rows below add what the message leaves out.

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
| `The Free plan includes 500 AI actions a month. Upgrade to keep going.` (an AI action limit) | This workspace has used this month's phrase suggestions. They start again on the 1st, and archiving does not give them back. Offer to keep editing by hand (`xaiku_set_field_text`), and mention once that a bigger plan has no limit. |
| `AI reads come with Starter. Nothing was read.` | AI reads are not on this workspace's plan. Say so once, and that plans are shown in the xaiku dashboard. Carry on with what the plan has (`reading-ai-reads`). |
| JSON with `"machineRead":null` and a `reason` | AI reads did not run and nothing was read. `reading-ai-reads` says what to do for each reason. |
| `The run didn't finish. Nothing was saved. Try again; if it keeps happening, see xaiku.com/support.` | An AI reads run failed part way. Nothing was saved. Ask the user before running again (`reading-ai-reads`). |
| JSON with `"error":"not_ready"` and `blockers` | Hand the blockers to `configuring-the-experiment`. |
| `xaiku hasn't heard from this experiment on the user's site yet. Until its code is on the page, visitors see the copy in the site's own code.…` | Say that in plain words and ask if they want to go live anyway. Retry with `confirmNotConnected: true` only after a yes, or finish the setup first (`integrating-the-sdk`). If they publish the copy themselves, use `publishing-manually`. |
| A message about a live, approved or archived version | Follow what the message says. An approved version is read-only: offer to unapprove it, make the edit, then approve it again. If it already has results, offer to change a copy instead (`editing-phrases`, "A version that has results"). On a live experiment, ask the user first, then retry with `confirmLive: true`. |
| `This experiment changed while the update was being saved, so nothing was saved.` | Someone else changed it at the same moment. Read it again with `xaiku_get_experiment`, then repeat the change once if it is still needed. Do not pass `confirmLive` for this. |
| `Traffic shares for this experiment are set automatically.` | Automatic traffic is on. Explain it, and turn it off only if the user wants fixed shares (`reading-results`, "Setting shares by hand"). The user can also switch it on the Integrate page's Traffic split card (`Automatic \| By hand`). |
| `Results can be added only to an experiment that uses Manual publish. The SDK records the numbers by itself.` | If no method is saved yet, save `manual` and retry. If the SDK serves the test, read its results instead (`reading-results`). Do not switch the method just to add numbers. |
| `Results can be added only for the control and the approved versions of this experiment…` | Read the versions again with `xaiku_list_variants` and match the names once more. Ask the user if one is unclear. |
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

## Where the test stands

`xaiku_list_variants`, `xaiku_create_experiment` and the tools that add, write, approve, archive or change versions return `test`. Speak about the control, approvals, the forecast and the next step only from the latest one, never from memory. If you have none, call `xaiku_list_variants`.

- `control`: `Control`, or `null` when none is set. The user's current copy is the control only once it is saved as one: `xaiku_create_variant` with `control: true`.
- `approved`: the approved versions, without the control.
- `shown`: the versions in the test. The control is there without approval.
- `live`: whether the test is on. With the SDK, visitors then get the versions in `shown`, once the site is connected. For a test published by hand, both describe what the user publishes in their own tool: xaiku shows visitors nothing.
- `canForecast`: whether a forecast can run now, plan included. When it is false, don't offer one.
- `next`: the next step, in one sentence. Say it in your own words when the user is ready to move on, not after every change.

## Showing versions

A chat can write copy without xaiku. What xaiku adds is that it knows how each phrase feels and can change that one phrase while the rest stays. Let the user see that.

1. **The full copy first**, the way a visitor would read it. One block per version, only the parts it really has, in page order, with plain labels. Say how it feels in 1–2 words, and what makes it different from the others.

   > **#1** — feels: clear, curious
   > **Headline:** See your servers live
   > **Subhead:** Sign in with email, Google, GitHub or SSO. First time? We'll create your account.
   > **Button:** Send link

2. **Then phrases and feelings, where they help**: when the user is choosing between versions, or says something feels off. Show only the part in question, not every phrase of every version.

   `editing-phrases` shows how, and what to do when feelings are missing.

3. **Close with what they can ask for**: one short line and 2-3 example requests, built from the copy you just showed, that they could send as they are. Mix the kinds and make them different each time. Leave out what they can't do right now, such as editing an approved version.

   These are shapes, not lines to repeat. Fill them with the user's real words:
   - a phrase: other ways to say "…" in #1, or "…" sounds too salesy
   - a feeling: more of one, less of one, or a different one, in one part of #2
   - one change everywhere: swap a word in every version, or the same casing on every button
   - their own words, or a part of #3 used in #1

`editing-phrases` says which tool does each. In the dashboard the user can do the same by hand: every phrase is tinted by its feeling, and clicking one opens other wordings, its feelings and its type.

## Talking to the user

The user is usually a marketer, not an engineer. They should see copy, not data.

- **Never paste tool output.** No JSON, field names (`parts`, `attr`, `phraseIndex`, `geneType`), hex colours, or raw IDs. Translate every result into plain words.
- **Say what you're doing, not which tool.** "Writing 3 versions of your banner…", not "Calling xaiku_generate_variants".
- **Name versions by their dashboard label** (Control, #1, #2…), as the tools return them, so the user can find them in the dashboard. A version keeps its number for good, so gaps are normal: after #2 is archived it is `Archived #2`, and #3 stays #3. Use IDs only inside tool calls, or if the user asks.
- **Every choice comes with context.** Before asking the user to pick, show what each option does to the whole version, not the fragment alone.
- **Flag problems in their terms.** "The button says 'Continue', the same as your SSO button", not "email_cta collides".
- **Suggest words, not directions.** When a version could be better, show the line you have in mind, as a visitor would read it, and say in one plain sentence why it helps. "Try a different angle" gives the user nothing to picture. Your line is a sample to react to: once they agree, have xaiku write it.
- **End with one clear next step** the user can answer without knowing how testing works, or numbered options with a recommendation.
- Point to the xaiku dashboard for deeper inspection.

## First message

If the user named xaiku and has not already said what they want to test, ask:

> "What copy do you want to test? A headline, an ad, an email or a button?"

If they have already said what they want to test, skip the question and go straight to `connecting-to-xaiku`.

Do not say xaiku is connected until a xaiku tool has answered. Invoke `connecting-to-xaiku` once the user has said what they want to test.

If you can already see a successful response from any xaiku tool in this conversation (e.g., you have called `xaiku_list_orgs` and got a real list), skip the question: the user is already onboarded.
