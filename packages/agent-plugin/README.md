# xaiku for AI assistants

Test your copy (headlines, ads, emails) with your AI assistant. xaiku writes the versions and forecasts them, and measures the winner for tests on your website or app. For ads and emails, you bring the numbers and it compares the versions. Forecasts are not part of the Free plan.

## Claude Code

Run these two commands in a terminal:

```
claude plugin marketplace add novykh/xaiku-sdk
claude plugin install xaiku@xaiku
```

Then open Claude Code, run `/mcp`, pick xaiku and sign in.

## Claude app

- **Connection only:** in Claude, open Customize, Connectors, add a custom connector with the URL `https://mcp.xaiku.com`, then press Connect and sign in.
- **Connection and guides:** in Claude, open Customize, Plugins, Add, Add marketplace, and enter `novykh/xaiku-sdk`. Or download `xaiku-claude.zip` from the [latest assistant packages release](https://github.com/novykh/xaiku-sdk/releases/tag/agent-plugin-latest) and choose Plugins, Add, Upload plugin.

Marketers can follow [xaiku.com/assistants](https://xaiku.com/assistants). Help: [xaiku.com/support](https://xaiku.com/support).

## Codex

Run these three commands in a terminal. The last one signs you in.

```
codex plugin marketplace add novykh/xaiku-sdk
codex plugin add xaiku@xaiku
codex mcp login xaiku
```

For the connection without the guides:

```
codex mcp add xaiku --url https://mcp.xaiku.com
codex mcp login xaiku
```

## ChatGPT

In the ChatGPT desktop app, click your name, then Settings, Plugins, Add, Add a marketplace. Enter `novykh/xaiku-sdk` as the source and press Add marketplace. Then press + next to xaiku and sign in.

[xaiku.com/integrations/chatgpt](https://xaiku.com/integrations/chatgpt) has every step.

## Update the plugin

- **Claude app:** open Customize, Plugins, Add, Manage marketplaces. In the menu next to xaiku, choose **Check for updates**. If you uploaded the ZIP, download the latest one and upload it again.
- **Claude Code:** run `claude plugin marketplace update xaiku`, then `claude plugin update xaiku@xaiku`, and restart Claude Code.
- **Codex and ChatGPT:** run `codex plugin marketplace upgrade xaiku`, then start a new chat. Restart the ChatGPT app if it is open.

With the connection only, there is nothing to update.

## Building the packages

`pnpm build:packages` builds both ZIPs into `dist/` from the same guides. Each plugin release attaches them to its GitHub release automatically.

## What the plugin runs and sends

- **One connection:** `https://mcp.xaiku.com`, xaiku's own server. You sign in with your xaiku account (OAuth). Your assistant sends it what you ask xaiku to do, such as the copy to test or the numbers you want to add, and gets back versions, forecasts and results from your own workspace.
- **Guides:** plain text in `skills/`. They run nothing.

The plugin has no hooks, so nothing runs when a chat starts. Nothing else is fetched or sent. See [xaiku's privacy policy](https://xaiku.com/privacy-policy).

## AI reads

AI reads show what AI models take away from your copy before you launch. Ask your assistant "how will AI describe my pricing headline?" and it runs them.

A few AI models each read a version several times and answer one question: "What is this and why would I want it?" Another model checks each answer against each phrase of the copy. A phrase survived, was dropped, or was misstated. You get counts, and the model's own words for every read that got something wrong.

An example, from a run where each version got 10 reads:

```
You:       Will AI get my price right on these two versions?
Assistant: 2 models read each version 5 times, 10 reads each. They saw only the copy.
           Control: nothing misstated in 10 reads.
           #1: 2 of 10 reads got "from $9 a month" wrong. One said "$9 a year".
               9 of 10 reads left out "Cancel anytime".
           The price misreading was not seen in the control's 10 reads.
           With 10 reads that may be chance.
           Want to rewrite that phrase in #1 and run the reads again?
```

What to know:

- The tool is `xaiku_machine_read_variants`. The guide is `reading-ai-reads`.
- It reads the control and the approved versions, up to 5 in one run. A run counts as one AI action and replaces the whole saved run, also for versions it did not read this time.
- A saved run says which versions were edited since. The assistant tells you, and offers to read again before quoting old counts.
- AI reads come with the Starter plan.
- The numbers are counts of reads, like "2 of 10 reads" when a version got 10. There is no score, no percentage and no rank, and no version "wins" on AI reads.
- The models see only the copy, not your page. They are API models, not the assistant apps.
- A run is a small sample: 10 reads per version in the example. Small gaps mean nothing, and the counts can change if you run it again.
- The checker and the grouping of misreadings are models too. They can be wrong.
- It is checked against your copy, not against facts.
- It is not what people did. Real traffic shows that.
- xaiku treats every reader the same way. It never shows AI visitors different copy than people.

## Use it

Tell your assistant what you want to test, for example "help me test a headline for my sale email".

xaiku measures tests it serves through its SDK on a website or app. With automatic traffic on, it suggests a winner once one version has a 99% chance to be best and every version has enough views. A site can also send its xaiku views and conversions to its own PostHog or Google Analytics 4: ask your assistant to turn it on when it gives you the code.

It does not connect to ad or email tools. For ads and emails you publish by hand, give your assistant two numbers per version from your own tool: delivered and unique clicks for an email, impressions and clicks (or conversions) for an ad. You can type them or share a CSV. xaiku saves them (`xaiku_add_results`) and your assistant reads the results with you.

- Use the same two numbers for every version.
- Bring the total so far each time. Saving replaces what was there, and your assistant asks you first.
- Added the wrong numbers? Save them again, or ask your assistant to remove them (`xaiku_remove_results`). It asks first, because removed results cannot be brought back.
- xaiku shows the numbers as you gave them. It can't leave out bots or move traffic for these tests.
- It works on every plan. Trends and statistics depend on the plan, as for any test.
