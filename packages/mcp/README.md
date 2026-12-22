# @xaiku/mcp

A local bridge to Xaiku's hosted connection for AI assistants, `https://mcp.xaiku.com`. It runs `mcp-remote`.

**Signing in through this bridge doesn't work right now.** Xaiku's sign-in doesn't support the client registration that `mcp-remote` asks for, so it stops with `does not support dynamic client registration`.

Connect your assistant straight to `https://mcp.xaiku.com` instead:

- **Claude app:** open Customize, Connectors, and add a custom connector with that URL.
- **Claude Code and Codex:** follow the [plugin README](https://github.com/novykh/xaiku-sdk/blob/main/packages/agent-plugin/README.md).

Help: [xaiku.com/support](https://xaiku.com/support).
