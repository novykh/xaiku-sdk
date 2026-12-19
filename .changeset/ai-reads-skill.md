---
"@xaiku/agent-plugin": minor
---

New guide: `reading-ai-reads`. Your assistant can now run AI reads and tell you what AI models take away from your copy before you launch.

Ask "how will AI describe my headline?" or "will ChatGPT get my price right?". The assistant calls the new `xaiku_machine_read_variants` tool. A few AI models each read a version several times, and another model checks each answer against each phrase of your copy. You hear which phrases were misstated, with the model's own words, which phrases most reads left out, and which misreadings show up in more than one version or in the control too.

What the assistant will and won't say:

- It reports counts as they are, like "2 of 10 reads" when a version got 10. Never a score, a percentage, a rank or "AI visibility". No version "wins" on AI reads.
- It says what the reads can't tell you. The models see only the copy, not your page. They are API models, not the assistant apps. A run is a small sample of reads. The checker is a model too, and it checks against your copy, not against facts.
- It keeps AI reads apart from the forecast and from real results. The forecast is a prediction. AI reads are what models said back. Real traffic shows what people did.
- It never suggests different copy for AI visitors.

Good to know:

- AI reads cover the control and the approved versions, up to 5 in one run.
- A run counts as one AI action and replaces the whole saved run, also for versions it did not read this time.
- When a version was edited after the saved run, the assistant says so and offers to read again before quoting old counts.
- AI reads come with the Starter plan.

`using-xaiku` routes to the new guide. `reading-the-forecast`, `editing-phrases` and `going-live` point to it. The package now holds 16 guides.
