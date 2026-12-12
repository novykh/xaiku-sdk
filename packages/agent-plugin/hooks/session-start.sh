#!/usr/bin/env bash
# session-start.sh — inject the xaiku orchestrator skill into the session.
#
# Reads skills/using-xaiku/SKILL.md from the plugin root and emits a
# SessionStart JSON response with `additionalContext`. The guide carries its
# own first-message rules, so nothing else is added.
#
# A missing skill file is a broken install — emit an empty JSON object
# rather than crash the session.

set -euo pipefail

PLUGIN_ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
ORCH_PATH="$PLUGIN_ROOT/skills/using-xaiku/SKILL.md"

if [[ ! -f "$ORCH_PATH" ]]; then
  printf '%s' '{}'
  exit 0
fi

ORCHESTRATOR_BODY=$(cat "$ORCH_PATH")

ADDITIONAL_CONTEXT=$(printf '<EXTREMELY-IMPORTANT>\n%s\n</EXTREMELY-IMPORTANT>' \
  "$ORCHESTRATOR_BODY")

ESCAPED=$(printf '%s' "$ADDITIONAL_CONTEXT" \
  | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')

printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":%s}}\n' \
  "$ESCAPED"
