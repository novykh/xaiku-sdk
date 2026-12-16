const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const {
  latestDecision,
  mayReplaceLatest,
  recordedVersion,
} = require('../../scripts/may-replace-latest')

const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..')
const SCRIPTS = path.join(REPO_ROOT, 'packages', 'agent-plugin', 'scripts')
const SCRIPT = path.join(SCRIPTS, 'attach-release-assets.sh')
const PACKAGE_VERSION = require('../../package.json').version
const ZIPS = ['xaiku-claude.zip', 'xaiku-chatgpt.zip']
const tagFor = version => `@xaiku/agent-plugin@${version}`
const notesFor = version => `Newest Claude and ChatGPT packages, built from ${tagFor(version)}.`

// Fake gh keeps every release's notes and files ("name|state|size|number") under $STATE. Like
// GitHub, it reports a node id as .id and the number only in apiUrl, which the REST rename needs.
// It refuses to upload over a file without --clobber, and can fail chosen steps once.
const FAKE = {
  gh: `#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
dir_of() { printf '%s' "$STATE/$(printf '%s' "$1" | tr '/@' '__')"; }
once() { [ -n "$1" ] && [ -f "$1" ] && { rm "$1"; return 0; }; return 1; }
notes() { while [ $# -gt 0 ]; do [ "$1" = "--notes" ] && { printf '%s' "$2"; return; }; shift; done; }
if [ "$1" = "api" ]; then
  once "$FAIL_RENAME_ONCE" && exit 1
  id=$(printf '%s' "$4" | sed 's#.*/assets/##'); new=$(printf '%s' "$6" | sed 's#^name=##')
  printf '%s' "$id" | grep -Eqx '[0-9]+' || { echo "HTTP 404: Not Found" >&2; exit 1; }
  for assets in "$STATE"/*/assets; do
    awk -F'|' -v OFS='|' -v id="$id" -v new="$new" '$4 == id { $1 = new } { print }' "$assets" > "$assets.new"; mv "$assets.new" "$assets"
  done
  exit 0
fi
dir=$(dir_of "$3")
case "$2" in
  view)
    if [ "$3" = "agent-plugin-latest" ] && [ -n "$LATEST_LOOKUP_FAILS" ]; then echo "HTTP 502: Bad Gateway" >&2; exit 1; fi
    [ -d "$dir" ] || { echo "release not found" >&2; exit 1; }
    case "$*" in
      *assets*)
        jq_expr=$(while [ $# -gt 0 ]; do [ "$1" = "--jq" ] && { printf '%s' "$2"; break; }; shift; done)
        while IFS='|' read -r name state size num; do
          [ -n "$name" ] && printf '{"id":"RA_node%s","apiUrl":"https://api.github.com/repos/o/r/releases/assets/%s","name":"%s","state":"%s","size":%s}\n' "$num" "$num" "$name" "$state" "$size"
        done < "$dir/assets" | jq -s '{assets: .}' | jq -r "$jq_expr" ;;
      *) cat "$dir/notes" ;;
    esac ;;
  create) mkdir -p "$dir"; : > "$dir/assets"; notes "$@" > "$dir/notes" ;;
  edit) notes "$@" > "$dir/notes" ;;
  delete-asset) grep -v "^$4|" "$dir/assets" > "$dir/assets.new"; mv "$dir/assets.new" "$dir/assets" ;;
  upload)
    once "$FAIL_UPLOAD_ONCE" && exit 1
    [ "$3" = "agent-plugin-latest" ] && once "$FAIL_LATEST_UPLOAD_ONCE" && exit 1
    clobber=""; case "$*" in *--clobber*) clobber=1 ;; esac
    shift 3
    for file in "$@"; do
      case "$file" in --*) continue ;; esac
      name=$(basename "$file")
      if grep -q "^$name|" "$dir/assets"; then
        [ -n "$clobber" ] || { echo "asset under the same name already exists" >&2; exit 1; }
        grep -v "^$name|" "$dir/assets" > "$dir/assets.new"; mv "$dir/assets.new" "$dir/assets"
      fi
      next=$(( $(cat "$STATE/counter" 2>/dev/null || echo 100) + 1 )); echo "$next" > "$STATE/counter"
      echo "$name|uploaded|3|$next" >> "$dir/assets"
    done ;;
esac
exit 0
`,
  git: `#!/usr/bin/env bash
echo "git $*" >> "$CALLS"
if [ "$1" = "rev-parse" ]; then echo "$HEAD_SHA"; exit 0; fi
if [ "$1" = "rev-list" ]; then echo "$TAG_SHA"; exit 0; fi
exit 0
`,
}

const releaseDir = (t, tag) => path.join(t.state, tag.replace(/[/@]/g, '_'))
const seedRelease = (t, tag, { notes = '', assets = [] } = {}) => {
  fs.mkdirSync(releaseDir(t, tag), { recursive: true })
  fs.writeFileSync(path.join(releaseDir(t, tag), 'notes'), notes)
  fs.writeFileSync(
    path.join(releaseDir(t, tag), 'assets'),
    assets.map((a, i) => `${a.includes('|') ? a : `${a}|uploaded|3`}|${i + 1}\n`).join('')
  )
}
const notesOf = (t, tag) => {
  const file = path.join(releaseDir(t, tag), 'notes')
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
}

// A checkout of the given version: real decision script, a build that writes placeholder ZIPs.
const fakeRepo = (dir, version) => {
  const scripts = path.join(dir, 'repo', 'packages', 'agent-plugin', 'scripts')
  fs.mkdirSync(scripts, { recursive: true })
  fs.writeFileSync(path.join(scripts, '..', 'package.json'), JSON.stringify({ version }))
  fs.copyFileSync(
    path.join(SCRIPTS, 'may-replace-latest.js'),
    path.join(scripts, 'may-replace-latest.js')
  )
  fs.writeFileSync(
    path.join(scripts, 'build-packages.js'),
    `const fs = require('node:fs'); fs.mkdirSync('packages/agent-plugin/dist', { recursive: true });
${JSON.stringify(ZIPS)}.forEach(z => fs.writeFileSync('packages/agent-plugin/dist/' + z, 'zip'))`
  )
  return path.join(dir, 'repo')
}

const setup = ({ version = PACKAGE_VERSION, realRepo = false } = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-attach-'))
  const bin = path.join(dir, 'bin')
  fs.mkdirSync(bin)
  Object.entries(FAKE).forEach(([name, body]) => {
    fs.writeFileSync(path.join(bin, name), body)
    fs.chmodSync(path.join(bin, name), 0o755)
  })
  const t = {
    dir,
    bin,
    version,
    tag: tagFor(version),
    calls: path.join(dir, 'calls.txt'),
    state: path.join(dir, 'state'),
    cwd: realRepo ? REPO_ROOT : fakeRepo(dir, version),
  }
  fs.mkdirSync(t.state)
  fs.writeFileSync(t.calls, '')
  seedRelease(t, t.tag)
  return t
}

const run = (t, env = {}, args = [t.version]) =>
  spawnSync('bash', [SCRIPT, ...args], {
    cwd: t.cwd,
    encoding: 'utf8',
    env: {
      PATH: `${t.bin}:${process.env.PATH}`,
      HOME: process.env.HOME,
      CALLS: t.calls,
      STATE: t.state,
      HEAD_SHA: 'abc',
      TAG_SHA: 'abc',
      ...env,
    },
  })

const ghCalls = t =>
  fs
    .readFileSync(t.calls, 'utf8')
    .split('\n')
    .filter(line => line.startsWith('gh '))
const assetsOf = (t, tag) => {
  const file = path.join(releaseDir(t, tag), 'assets')
  if (!fs.existsSync(file)) return []
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(line => line.split('|')[0])
    .sort()
}
const uploadsTo = (t, tag) =>
  ghCalls(t).filter(line => line.startsWith(`gh release upload ${tag} `))
const failOnce = (t, name) => {
  const file = path.join(t.dir, name)
  fs.writeFileSync(file, '')
  return file
}

describe('attach-release-assets.sh', () => {
  const STAGED = ['xaiku-chatgpt.next.zip', 'xaiku-claude.next.zip']
  const sortedZips = [...ZIPS].sort()

  test('builds the real packages and attaches them to the version release and the latest release', () => {
    const t = setup({ realRepo: true })
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.0.1'), assets: ZIPS })
    const res = run(t)
    expect(res.status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor(PACKAGE_VERSION))
  })

  test('records the version on the latest release before replacing its packages', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.0.1'), assets: ZIPS })
    run(t)
    const calls = ghCalls(t)
    const claim = calls.findIndex(line => line.startsWith('gh release edit agent-plugin-latest'))
    const upload = calls.findIndex(line => line.startsWith('gh release upload agent-plugin-latest'))
    expect(claim).toBeGreaterThan(-1)
    expect(claim).toBeLessThan(upload)
  })

  test('replaces latest packages without deleting one before its replacement is uploaded', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.0.1'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    const calls = ghCalls(t)
    expect(uploadsTo(t, 'agent-plugin-latest').some(line => line.includes('--clobber'))).toBe(false)
    ZIPS.forEach(zip => {
      const staged = zip.replace('.zip', '.next.zip')
      const upload = calls.findIndex(
        l => l.startsWith('gh release upload agent-plugin-latest') && l.includes(staged)
      )
      const remove = calls.findIndex(
        l => l === `gh release delete-asset agent-plugin-latest ${zip} --yes`
      )
      const rename = calls.findIndex(l => l.startsWith('gh api') && l.includes(`name=${zip}`))
      expect(upload).toBeGreaterThan(-1)
      expect(upload).toBeLessThan(remove)
      expect(remove).toBeLessThan(rename)
    })
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
  })

  test('a failed upload to the latest release keeps the working download, and a rerun finishes', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.0.1'), assets: ZIPS })
    const flag = failOnce(t, 'fail-latest-once')
    expect(run(t, { FAIL_LATEST_UPLOAD_ONCE: flag }).status).not.toBe(0)
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor(t.version))
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
  })

  test('a rename that fails is repaired by a rerun, leaving no staged files', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.0.1'), assets: ZIPS })
    const flag = failOnce(t, 'fail-rename-once')
    expect(run(t, { FAIL_RENAME_ONCE: flag }).status).not.toBe(0)
    expect(run(t).status).toBe(0)
    const latest = assetsOf(t, 'agent-plugin-latest')
    expect(latest).toEqual(sortedZips)
    STAGED.forEach(staged => expect(latest).not.toContain(staged))
  })

  test('creates the latest release for a stable version when it does not exist, never as the repo latest', () => {
    const t = setup()
    expect(run(t).status).toBe(0)
    const create = ghCalls(t).find(line => line.startsWith('gh release create'))
    expect(create).toMatch(/^gh release create agent-plugin-latest .*--latest=false/)
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor(t.version))
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
  })

  test('a prerelease attaches its own packages but never creates the latest release', () => {
    const t = setup({ version: '0.2.0-beta.0' })
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(
      ghCalls(t).some(line => line.includes('agent-plugin-latest') && !line.includes('view'))
    ).toBe(false)
    expect(notesOf(t, 'agent-plugin-latest')).toBeNull()
  })

  test('a prerelease never replaces stable latest packages', () => {
    const t = setup({ version: '0.3.0-beta.0' })
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.2.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, 'agent-plugin-latest')).toEqual([])
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor('0.2.0'))
  })

  test('a stale run attaches its own release but leaves newer latest packages alone', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('99.0.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, 'agent-plugin-latest')).toEqual([])
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor('99.0.0'))
  })

  test('refuses to replace latest packages whose version cannot be read', () => {
    const t = setup()
    seedRelease(t, 'agent-plugin-latest', { notes: 'Edited by hand.', assets: ZIPS })
    const res = run(t)
    expect(res.status).not.toBe(0)
    expect(res.stdout + res.stderr).toMatch(/cannot tell which version/)
    expect(uploadsTo(t, 'agent-plugin-latest')).toEqual([])
    expect(notesOf(t, 'agent-plugin-latest')).toBe('Edited by hand.')
  })

  test('a failed lookup of the latest release stops the run instead of creating one', () => {
    const t = setup()
    const res = run(t, { LATEST_LOOKUP_FAILS: '1' })
    expect(res.status).not.toBe(0)
    expect(res.stderr).toMatch(/HTTP 502/)
    expect(ghCalls(t).some(line => line.startsWith('gh release create'))).toBe(false)
    expect(uploadsTo(t, 'agent-plugin-latest')).toEqual([])
  })

  test('recovery does not replace packages the version release already has', () => {
    const t = setup()
    seedRelease(t, t.tag, { assets: ZIPS })
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor(t.version), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([])
  })

  test('recovery attaches only the package the version release is missing', () => {
    const t = setup()
    seedRelease(t, t.tag, { assets: ['xaiku-claude.zip'] })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([
      `gh release upload ${t.tag} packages/agent-plugin/dist/xaiku-chatgpt.zip`,
    ])
  })

  test('recovery replaces only a version file GitHub reports as broken', () => {
    const t = setup()
    seedRelease(t, t.tag, { assets: ['xaiku-claude.zip', 'xaiku-chatgpt.zip|starter|0'] })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([
      `gh release upload ${t.tag} packages/agent-plugin/dist/xaiku-chatgpt.zip --clobber`,
    ])
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
  })

  test('a prerelease that lost its packages gets them back without being promoted', () => {
    const t = setup({ version: '0.2.0-beta.1' })
    seedRelease(t, 'agent-plugin-latest', { notes: notesFor('0.1.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(notesOf(t, 'agent-plugin-latest')).toBe(notesFor('0.1.0'))
  })

  test('a failed upload fails the run, and running it again attaches the packages', () => {
    const t = setup()
    const flag = failOnce(t, 'fail-once')
    expect(run(t, { FAIL_UPLOAD_ONCE: flag }).status).not.toBe(0)
    expect(ghCalls(t).some(line => line.includes('agent-plugin-latest'))).toBe(false)
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(assetsOf(t, 'agent-plugin-latest')).toEqual(sortedZips)
  })

  test('refuses to build from a checkout that is not the released tag', () => {
    const t = setup()
    const res = run(t, { HEAD_SHA: 'abc', TAG_SHA: 'def' })
    expect(res.status).not.toBe(0)
    expect(res.stderr).toMatch(/not the released source/)
    expect(ghCalls(t).some(line => line.startsWith('gh release upload'))).toBe(false)
  })

  test('refuses a version that does not match the package', () => {
    const t = setup()
    const res = run(t, {}, ['9.9.9'])
    expect(res.status).not.toBe(0)
    expect(ghCalls(t).some(line => line.startsWith('gh release upload'))).toBe(false)
  })
})

describe('latestDecision', () => {
  test.each([
    [null, '0.1.0', 'replace'],
    [null, '0.2.0-beta.0', 'skip'],
    [notesFor('0.2.0'), '0.3.0', 'replace'],
    [notesFor('0.3.0'), '0.3.0', 'replace'],
    [notesFor('0.3.0'), '0.2.0', 'skip'],
    [notesFor('0.3.0'), '0.3.0-beta.0', 'skip'],
    [notesFor('0.3.0-beta.0'), '0.3.0', 'replace'],
    ['Edited by hand.', '0.3.0', 'refuse'],
    [null, 'latest', 'refuse'],
  ])('notes %p, candidate %p → %p', (notes, candidate, expected) => {
    expect(latestDecision(notes, candidate)).toBe(expected)
  })
})

describe('mayReplaceLatest', () => {
  test.each([
    ['0.2.9', '0.10.0', true],
    ['0.10.0', '0.9.9', false],
    ['0.2.0', '0.3.0-beta.0', false],
  ])('recorded %p, candidate %p → %p', (recorded, candidate, expected) => {
    expect(mayReplaceLatest(recorded, candidate)).toBe(expected)
  })

  test('reads the version the notes record, and nothing from other text', () => {
    expect(recordedVersion(notesFor('0.3.0'))).toBe('0.3.0')
    expect(recordedVersion(notesFor('0.3.0-beta.1'))).toBe('0.3.0-beta.1')
    expect(recordedVersion('Newest Claude and ChatGPT packages.')).toBe('')
  })
})

describe('release workflows', () => {
  const read = file => fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', file), 'utf8')
  const release = read('release.yml')
  const recovery = read('attach-assistant-packages.yml')

  test('both workflows run the script', () => {
    expect(release).toContain(
      'bash packages/agent-plugin/scripts/attach-release-assets.sh "$version"'
    )
    expect(recovery).toContain('workflow_dispatch:')
    expect(recovery).toContain(
      'bash packages/agent-plugin/scripts/attach-release-assets.sh "$VERSION"'
    )
  })

  // GitHub cancels a waiting run when another joins a group with the default single queue.
  test('both workflows share one queue that keeps every waiting run instead of cancelling it', () => {
    const group =
      /concurrency:\n\s+group: xaiku-assistant-packages\n\s+cancel-in-progress: false\n\s+queue: max/
    expect(release).toMatch(group)
    expect(recovery).toMatch(group)
  })

  test('the recovery workflow checks the version before it checks out the fully named tag', () => {
    const check = recovery.indexOf("grep -Eq '^[0-9]+\\.[0-9]+\\.[0-9]+$'")
    const checkout = recovery.indexOf('uses: actions/checkout')
    expect(check).toBeGreaterThan(-1)
    expect(check).toBeLessThan(checkout)
    expect(recovery).toContain("ref: 'refs/tags/@xaiku/agent-plugin@${{ inputs.version }}'")
    recovery
      .split('\n')
      .filter(line => /^\s+run:/.test(line))
      .forEach(line => expect(line).not.toContain('${{'))
  })
})
