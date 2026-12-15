#!/usr/bin/env bash
# Attach the Claude and ChatGPT packages to a released @xaiku/agent-plugin version.
# Run from the repository root, checked out at that version's tag. Safe to run again:
# uploads replace files of the same name.
set -euo pipefail

version="${1:?usage: attach-release-assets.sh <version>}"
tag="@xaiku/agent-plugin@${version}"
dist="packages/agent-plugin/dist"

package_version=$(node -p "require('./packages/agent-plugin/package.json').version")
if [ "$package_version" != "$version" ]; then
  echo "packages/agent-plugin is at ${package_version}, not ${version}." >&2
  exit 1
fi

if [ "$(git rev-parse HEAD)" != "$(git rev-list -n 1 "refs/tags/${tag}")" ]; then
  echo "HEAD is not the released source of ${tag}; check out that tag first." >&2
  exit 1
fi

node packages/agent-plugin/scripts/build-packages.js
gh release upload "$tag" "${dist}/xaiku-claude.zip" "${dist}/xaiku-chatgpt.zip" --clobber

# The website links to this fixed tag. Its notes record the version it holds, and a run claims
# it before uploading, so a stale or prerelease run never overwrites newer packages, and a run
# that fails part way can be repeated for the same version.
notes="Newest Claude and ChatGPT packages, built from ${tag}."
if current=$(gh release view agent-plugin-latest --json body --jq .body 2>/dev/null); then
  if ! node packages/agent-plugin/scripts/may-replace-latest.js "$current" "$version"; then
    exit 0
  fi
  gh release edit agent-plugin-latest --latest=false --notes "$notes"
else
  gh release create agent-plugin-latest --target "$(git rev-parse HEAD)" --latest=false \
    --title "xaiku assistant packages (latest)" --notes "$notes"
fi
gh release upload agent-plugin-latest "${dist}/xaiku-claude.zip" "${dist}/xaiku-chatgpt.zip" --clobber
