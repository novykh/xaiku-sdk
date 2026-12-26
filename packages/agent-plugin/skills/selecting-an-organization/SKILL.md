---
name: selecting-an-organization
description: 'Use when no workspace (org) is chosen for the session, the user mentions a different workspace or organization, or before any other xaiku tool call. Remembers it for the session.'
---

# selecting-an-organization

## Preconditions

- Connection is established (`connecting-to-xaiku` has run successfully).
- No `orgId` is currently held for the session, OR the user has switched context.

## What to do

1. Call `xaiku_list_orgs`. Returns `personal` and every organization the user belongs to, each with `id`, `slug` and `name`.
2. If only `personal` comes back, use it silently.
3. If there's more than one: show the user the names, ask which to use. Keep the message short.
4. Remember the chosen `id` for the rest of the session: every other xaiku call takes it as `orgId`. Keep its `slug` too, for dashboard links.
5. Hand off to the next skill dictated by state:
   - If the user mentioned creating/editing a voice → `managing-voices`.
   - If the user described something to test → `creating-an-experiment`.
   - Otherwise → wait for user direction.

## The `personal` sentinel

`personal` is not an organization. It's the per-user workspace. Pass the literal string `"personal"` as `orgId` in subsequent tool calls. The MCP server maps it to the user's personal ownerId.

## Red flags

| Thought | Reality |
|---|---|
| "I'll pick the org named 'Default'" | Ask the user. Don't guess. |
| "I can call tools without orgId" | No — every xaiku tool except `xaiku_list_orgs` requires `orgId`. |

## Next likely skill

State-dependent: `managing-voices`, `creating-an-experiment`, or back to orchestrator routing.
