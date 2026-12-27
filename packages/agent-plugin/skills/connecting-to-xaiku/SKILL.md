---
name: connecting-to-xaiku
description: 'Use when xaiku work needs its first sign-in, a xaiku tool says you are not signed in (or 401), or the user asks to reconnect xaiku. Not for signing in to anything else.'
---

# connecting-to-xaiku

## Preconditions

The user wants xaiku (see `using-xaiku`, "When to start"), and:

- A xaiku MCP tool has never been called successfully this session, OR
- A xaiku MCP tool just returned 401/unauthorized, or `You are not signed in to xaiku. Sign in again, then retry.`

## What to do

1. Tell the user a sign-in window will open for xaiku.
2. If a xaiku sign-in or authenticate tool is offered, call it. Otherwise call any xaiku tool (e.g., `xaiku_list_orgs`). Either way the app opens a sign-in window; the user signs in to xaiku and comes back to the chat.
3. Once a xaiku tool such as `xaiku_list_orgs` answers, confirm: *"Connected. I can see your xaiku account."*
4. Hand off to `selecting-an-organization`.

## No xaiku tools at all

When there is no xaiku tool to call, and no xaiku sign-in or authenticate tool either, the coaching is installed but the connection is not. Tell the user to open xaiku under the app's connectors (or the xaiku plugin's page), press Connect, sign in, then say "done". Do not write variants or quote numbers in the meantime.

## Red flags

| Thought | Reality |
|---|---|
| "I'll ask for an API key" | No — xaiku signs the user in through a sign-in window. No keys to paste. |
| "The 401 means xaiku is broken" | No — it means the token expired or never existed. Trigger the flow. |

## Next likely skill

`selecting-an-organization`
