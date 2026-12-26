#!/usr/bin/env bash
# session-start.sh — inject the xaiku orchestrator skill into the session.
#
# Reads skills/using-xaiku/SKILL.md from the plugin root and emits a
# SessionStart JSON response with `additionalContext`. The guide carries its
# own first-message rules, so nothing else is added.
#
# Claude Code shows only a short preview of a context over 10,000 characters,
# so the frontmatter and the long table of failure messages stay behind. The
# skill still has both.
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

ORCHESTRATOR_BODY=$(awk '
  NR == 1 && /^---$/ { frontmatter = 1; next }
  frontmatter { if (/^---$/) frontmatter = 0; next }
  /^## / { skipping = 0 }
  skipping { next }
  { print }
  /^## If a call fails$/ {
    print "\nWhen a xaiku tool fails or refuses, open the `using-xaiku` skill and follow the row for that message before you retry.\n"
    skipping = 1
  }
' "$ORCH_PATH")

ADDITIONAL_CONTEXT=$(printf '<EXTREMELY-IMPORTANT>\n%s\n</EXTREMELY-IMPORTANT>' \
  "$ORCHESTRATOR_BODY")

TAB=$(printf '\t')
ESCAPED=$(printf '%s' "$ADDITIONAL_CONTEXT" \
  | tr -d '\r' \
  | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' -e "s/$TAB/\\\\t/g" \
  | awk 'NR > 1 { printf "\\n" } { printf "%s", $0 }')

printf '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"%s"}}\n' \
  "$ESCAPED"
