#!/usr/bin/env bash
# Attach the Claude and ChatGPT packages to a released @xaiku/agent-plugin version.
# Run from the repository root, checked out at that version's tag. Safe to run again: it
# keeps complete files and finishes what a failed run left.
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

zips=(xaiku-claude.zip xaiku-chatgpt.zip)
# One line per attached file: "id state size name". The REST id the rename needs is the end of
# apiUrl; .id is a GraphQL node id that the REST API does not accept.
assets_of() {
  gh release view "$1" --json assets \
    --jq '.assets[] | "\(.apiUrl | split("/") | last) \(.state) \(.size) \(.name)"'
}

# The version release keeps every package GitHub reports as complete. Missing ones are added;
# a broken one (not uploaded, or empty) is replaced, since --clobber deletes it first anyway.
version_assets=$(assets_of "$tag")
for zip in "${zips[@]}"; do
  line=$(awk -v name="$zip" '$4 == name' <<< "$version_assets")
  if [ -z "$line" ]; then
    gh release upload "$tag" "${dist}/${zip}"
  elif ! awk '$2 == "uploaded" && $3 > 0 { ok = 1 } END { exit !ok }' <<< "$line"; then
    gh release upload "$tag" "${dist}/${zip}" --clobber
  fi
done

# The website links to the fixed agent-plugin-latest tag. Its notes record the version it holds,
# and a run claims it before uploading. may-replace-latest.js decides: 0 replace, 10 leave it,
# anything else stops the run for a person to look.
lookup_error=$(mktemp)
staging=$(mktemp -d)
trap 'rm -rf "$lookup_error" "$staging"' EXIT
if current=$(gh release view agent-plugin-latest --json body --jq .body 2> "$lookup_error"); then
  decide=(node packages/agent-plugin/scripts/may-replace-latest.js --notes "$current" "$version")
elif grep -q "release not found" "$lookup_error"; then
  decide=(node packages/agent-plugin/scripts/may-replace-latest.js --missing "$version")
else
  cat "$lookup_error" >&2
  echo "Could not look up agent-plugin-latest; nothing was changed there." >&2
  exit 1
fi
set +e
"${decide[@]}"
decision=$?
set -e
case "$decision" in
  0) ;;
  10) exit 0 ;;
  *) exit 1 ;;
esac

notes="Newest Claude and ChatGPT packages, built from ${tag}."
if [ "${decide[2]}" = "--notes" ]; then
  gh release edit agent-plugin-latest --latest=false --notes "$notes"
else
  gh release create agent-plugin-latest --target "$(git rev-parse HEAD)" --latest=false \
    --title "xaiku assistant packages (latest)" --notes "$notes"
fi
# --clobber deletes a file before uploading its replacement, so a failed upload would break the
# download. Each package goes up under a staged name first; only then is the old one deleted and
# the new one renamed into place. A rerun replaces any staged file left by a failed run.
for zip in "${zips[@]}"; do
  staged="${zip%.zip}.next.zip"
  if awk -v name="$staged" '$4 == name { found = 1 } END { exit !found }' <<< "$(assets_of agent-plugin-latest)"; then
    gh release delete-asset agent-plugin-latest "$staged" --yes
  fi
  cp "${dist}/${zip}" "${staging}/${staged}"
  gh release upload agent-plugin-latest "${staging}/${staged}"
  latest_assets=$(assets_of agent-plugin-latest)
  staged_id=$(awk -v name="$staged" '$4 == name { print $1 }' <<< "$latest_assets")
  if [ -z "$staged_id" ]; then
    echo "${staged} did not appear on agent-plugin-latest after upload." >&2
    exit 1
  fi
  if awk -v name="$zip" '$4 == name { found = 1 } END { exit !found }' <<< "$latest_assets"; then
    gh release delete-asset agent-plugin-latest "$zip" --yes
  fi
  gh api -X PATCH "repos/{owner}/{repo}/releases/assets/${staged_id}" -f "name=${zip}" > /dev/null
done
