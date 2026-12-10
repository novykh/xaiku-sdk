---
"@xaiku/agent-plugin": patch
---

`reading-results` passes the suggested winner it showed the user as `winnerId` to `xaiku_promote_winner`, and reads the results again when the promote is refused because the winner changed. The skills point to the Integrate page's Traffic split switch (`Automatic | By hand`) for turning automatic traffic on or off.
