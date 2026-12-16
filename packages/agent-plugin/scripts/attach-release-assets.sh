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
latest="agent-plugin-latest"

# One line per attached file: "id state size digest name". The REST id a rename needs is the end
# of apiUrl; .id is a GraphQL node id that the REST API does not accept.
assets_of() {
  gh release view "$1" --json assets \
    --jq '.assets[] | "\(.apiUrl | split("/") | last) \(.state) \(.size) \(.digest // "-") \(.name)"'
}
# asset_field <assets> <name> <column>
asset_field() { awk -v name="$2" -v column="$3" '$5 == name { print $column }' <<< "$1"; }
is_complete() { [ "$(asset_field "$1" "$2" 2)" = "uploaded" ] && [ "$(asset_field "$1" "$2" 3)" -gt 0 ]; }
# Removing a leftover is tidying up: the downloads are already right, so a failure only warns
# and the next run removes it.
remove_leftover() {
  gh release delete-asset "$1" "$2" --yes || echo "Could not remove the leftover $2 from $1; the next run will." >&2
}
rename_asset() { gh api -X PATCH "repos/{owner}/{repo}/releases/assets/$1" -f "name=$2" > /dev/null; }
digest_of() {
  node -e 'const c = require("node:crypto"), fs = require("node:fs")
    console.log("sha256:" + c.createHash("sha256").update(fs.readFileSync(process.argv[1])).digest("hex"))' "$1"
}

# The version release keeps every package GitHub reports as complete. Missing ones are added;
# a broken one (not uploaded, or empty) is replaced, since --clobber deletes it first anyway.
version_assets=$(assets_of "$tag")
for zip in "${zips[@]}"; do
  if [ -z "$(asset_field "$version_assets" "$zip" 1)" ]; then
    gh release upload "$tag" "${dist}/${zip}"
  elif ! is_complete "$version_assets" "$zip"; then
    gh release upload "$tag" "${dist}/${zip}" --clobber
  fi
done

# The website links to the fixed agent-plugin-latest tag. Its notes record the version it holds,
# and a run claims it before uploading. may-replace-latest.js decides: 0 replace, 10 leave it,
# anything else stops the run for a person to look.
lookup_error=$(mktemp)
staging=$(mktemp -d)
trap 'rm -rf "$lookup_error" "$staging"' EXIT
if current=$(gh release view "$latest" --json body --jq .body 2> "$lookup_error"); then
  latest_exists=1
  decide=(node packages/agent-plugin/scripts/may-replace-latest.js --notes "$current" "$version")
elif grep -q "release not found" "$lookup_error"; then
  latest_exists=""
  decide=(node packages/agent-plugin/scripts/may-replace-latest.js --missing "$version")
else
  cat "$lookup_error" >&2
  echo "Could not look up ${latest}; nothing was changed there." >&2
  exit 1
fi

# GitHub cannot swap two files in one step, so a replacement sets the working file aside as
# <name>.prev.zip for a moment (see below). If an earlier run stopped right there, the download
# name is missing: put the file back before anything else. Any run does this, whatever its
# version, because it only restores what was there and never adds its own packages.
if [ -n "$latest_exists" ]; then
  latest_assets=$(assets_of "$latest")
  for zip in "${zips[@]}"; do
    previous_id=$(asset_field "$latest_assets" "${zip%.zip}.prev.zip" 1)
    if [ -z "$(asset_field "$latest_assets" "$zip" 1)" ] && [ -n "$previous_id" ]; then
      rename_asset "$previous_id" "$zip"
    fi
  done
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
if [ -n "$latest_exists" ]; then
  gh release edit "$latest" --latest=false --notes "$notes"
else
  gh release create "$latest" --target "$(git rev-parse HEAD)" --latest=false \
    --title "xaiku assistant packages (latest)" --notes "$notes"
fi

# Replacing a download without ever deleting the working copy first:
#   1. upload the new file as <name>.next.zip (the download is untouched if this fails);
#   2. rename the working file to <name>.prev.zip;
#   3. rename <name>.next.zip to <name>.zip; if that fails, rename the .prev file back;
#   4. delete <name>.prev.zip.
# Between 2 and 3 the download name does not exist. GitHub has no atomic swap and refuses two
# files with one name, so that moment cannot be removed, only kept to two quick renames. A run
# killed there leaves the old file as .prev, which the next run of any version puts back (above).
for zip in "${zips[@]}"; do
  next="${zip%.zip}.next.zip"
  previous="${zip%.zip}.prev.zip"
  wanted=$(digest_of "${dist}/${zip}")
  latest_assets=$(assets_of "$latest")

  # The download name exists here, so a .prev file is only a leftover from a finished swap.
  if [ -n "$(asset_field "$latest_assets" "$zip" 1)" ] && [ -n "$(asset_field "$latest_assets" "$previous" 1)" ]; then
    remove_leftover "$latest" "$previous"
  fi

  # A staged file is reused only when it is complete and byte-for-byte this build.
  next_id=$(asset_field "$latest_assets" "$next" 1)
  if [ -n "$next_id" ]; then
    if ! is_complete "$latest_assets" "$next" || [ "$(asset_field "$latest_assets" "$next" 4)" != "$wanted" ]; then
      gh release delete-asset "$latest" "$next" --yes
      next_id=""
    fi
  fi

  if [ "$(asset_field "$latest_assets" "$zip" 4)" = "$wanted" ] && is_complete "$latest_assets" "$zip"; then
    if [ -n "$next_id" ]; then remove_leftover "$latest" "$next"; fi
    continue
  fi

  if [ -z "$next_id" ]; then
    cp "${dist}/${zip}" "${staging}/${next}"
    gh release upload "$latest" "${staging}/${next}"
    latest_assets=$(assets_of "$latest")
    next_id=$(asset_field "$latest_assets" "$next" 1)
    if [ -z "$next_id" ] || ! is_complete "$latest_assets" "$next"; then
      echo "${next} is not complete on ${latest} after upload; ${zip} was left as it was." >&2
      exit 1
    fi
  fi

  current_id=$(asset_field "$latest_assets" "$zip" 1)
  if [ -n "$current_id" ] && ! rename_asset "$current_id" "$previous"; then
    echo "Could not set ${zip} aside on ${latest}; it was left as it was. Run this again." >&2
    exit 1
  fi
  if ! rename_asset "$next_id" "$zip"; then
    if [ -z "$current_id" ]; then
      echo "Could not rename ${next} to ${zip} on ${latest}. Run this again." >&2
    elif rename_asset "$current_id" "$zip"; then
      echo "Could not rename ${next} to ${zip} on ${latest}; the earlier ${zip} is back in place. Run this again." >&2
    else
      echo "Could not rename ${next} to ${zip} on ${latest}, nor put the earlier file back: it is ${previous}. Run this again to restore it." >&2
    fi
    exit 1
  fi
  if [ -n "$current_id" ]; then remove_leftover "$latest" "$previous"; fi
done
