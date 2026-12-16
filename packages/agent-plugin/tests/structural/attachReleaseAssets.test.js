const crypto = require('node:crypto')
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

// Fake gh keeps every release's notes and files (a JSON list) under $STATE. Like GitHub, it
// reports a node id as .id and the REST number only in apiUrl, gives each file a sha256 digest,
// and refuses two files with one name. Steps listed in the $FAIL_* files fail once each.
const FAKE = {
  gh: `#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
dir_of() { printf '%s' "$STATE/$(printf '%s' "$1" | tr '/@' '__')"; }
fails() { [ -n "$1" ] && [ -f "$1" ] && grep -qxF "$2" "$1" || return 1
  awk -v hit="$2" '!done && $0 == hit { done = 1; next } { print }' "$1" > "$1.new"; mv "$1.new" "$1"; }
notes() { while [ $# -gt 0 ]; do [ "$1" = "--notes" ] && { printf '%s' "$2"; return; }; shift; done; }
save() { cat > "$1.new" && mv "$1.new" "$1"; }
if [ "$1" = "api" ]; then
  id=$(printf '%s' "$4" | sed 's#.*/assets/##'); new=$(printf '%s' "$6" | sed 's#^name=##')
  printf '%s' "$id" | grep -Eqx '[0-9]+' || { echo "HTTP 404: Not Found" >&2; exit 1; }
  fails "$FAIL_RENAME_TO" "$new" && { echo "HTTP 502: Bad Gateway" >&2; exit 1; }
  for assets in "$STATE"/*/assets; do
    jq -e --argjson id "$id" 'any(.[]; .num == $id)' "$assets" > /dev/null || continue
    jq -e --arg new "$new" 'any(.[]; .name == $new)' "$assets" > /dev/null && { echo "HTTP 422: already_exists" >&2; exit 1; }
    jq --argjson id "$id" --arg new "$new" 'map(if .num == $id then .name = $new else . end)' "$assets" | save "$assets"
    exit 0
  done
  echo "HTTP 404: Not Found" >&2; exit 1
fi
dir=$(dir_of "$3")
case "$2" in
  view)
    if [ "$3" = "agent-plugin-latest" ] && [ -n "$LATEST_LOOKUP_FAILS" ]; then echo "HTTP 502: Bad Gateway" >&2; exit 1; fi
    [ -d "$dir" ] || { echo "release not found" >&2; exit 1; }
    case "$*" in
      *assets*)
        jq_expr=$(while [ $# -gt 0 ]; do [ "$1" = "--jq" ] && { printf '%s' "$2"; break; }; shift; done)
        jq '{assets: map(. + {id: ("RA_node" + (.num | tostring)), apiUrl: ("https://api.github.com/repos/o/r/releases/assets/" + (.num | tostring))})}' "$dir/assets" | jq -r "$jq_expr" ;;
      *) cat "$dir/notes" ;;
    esac ;;
  create) mkdir -p "$dir"; echo '[]' > "$dir/assets"; notes "$@" > "$dir/notes" ;;
  edit) notes "$@" > "$dir/notes" ;;
  delete-asset)
    fails "$FAIL_DELETE_OF" "$4" && { echo "HTTP 502: Bad Gateway" >&2; exit 1; }
    jq --arg name "$4" 'map(select(.name != $name))' "$dir/assets" | save "$dir/assets" ;;
  upload)
    clobber=""; case "$*" in *--clobber*) clobber=1 ;; esac
    shift 3
    for file in "$@"; do
      case "$file" in --*) continue ;; esac
      name=$(basename "$file")
      fails "$FAIL_UPLOAD_OF" "$name" && { echo "HTTP 502: Bad Gateway" >&2; exit 1; }
      if jq -e --arg name "$name" 'any(.[]; .name == $name)' "$dir/assets" > /dev/null; then
        [ -n "$clobber" ] || { echo "asset under the same name already exists" >&2; exit 1; }
        jq --arg name "$name" 'map(select(.name != $name))' "$dir/assets" | save "$dir/assets"
      fi
      next=$(( $(cat "$STATE/counter" 2>/dev/null || echo 100) + 1 )); echo "$next" > "$STATE/counter"
      digest="sha256:$(shasum -a 256 "$file" | awk '{ print $1 }')"
      jq --arg name "$name" --argjson num "$next" --arg digest "$digest" '. + [{name: $name, state: "uploaded", size: 3, num: $num, digest: $digest}]' "$dir/assets" | save "$dir/assets"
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

const sha256 = text => `sha256:${crypto.createHash('sha256').update(text).digest('hex')}`
// What the placeholder build writes, so a test can seed a file "already built from this version".
const builtContent = (version, zip) => `${zip} built from ${version}`
const builtDigest = (version, zip) => sha256(builtContent(version, zip))
const oldDigest = zip => sha256(`an earlier ${zip}`)
const old = zip => ({ name: zip, digest: oldDigest(zip) })
const staged = zip => zip.replace('.zip', '.next.zip')
const backup = zip => zip.replace('.zip', '.prev.zip')

// File numbers are unique across releases, as on GitHub.
const seedNumber = (t, i) => {
  t.seeded = (t.seeded || 0) + 1
  return t.seeded * 10 + i
}
const releaseDir = (t, tag) => path.join(t.state, tag.replace(/[/@]/g, '_'))
const seedRelease = (t, tag, { notes = '', assets = [] } = {}) => {
  fs.mkdirSync(releaseDir(t, tag), { recursive: true })
  fs.writeFileSync(path.join(releaseDir(t, tag), 'notes'), notes)
  const files = assets.map((asset, i) => ({
    state: 'uploaded',
    size: 3,
    num: seedNumber(t, i),
    ...(typeof asset === 'string' ? old(asset) : asset),
  }))
  fs.writeFileSync(path.join(releaseDir(t, tag), 'assets'), JSON.stringify(files))
}
const notesOf = (t, tag) => {
  const file = path.join(releaseDir(t, tag), 'notes')
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null
}
const filesOf = (t, tag) => {
  const file = path.join(releaseDir(t, tag), 'assets')
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []
}
const assetsOf = (t, tag) =>
  filesOf(t, tag)
    .map(file => file.name)
    .sort()
const digestOf = (t, tag, name) => filesOf(t, tag).find(file => file.name === name)?.digest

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
${JSON.stringify(ZIPS)}.forEach(z => fs.writeFileSync('packages/agent-plugin/dist/' + z, z + ' built from ${version}'))`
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
const callsSince = (t, mark) => ghCalls(t).slice(mark)
const uploadsTo = (t, tag) =>
  ghCalls(t).filter(line => line.startsWith(`gh release upload ${tag} `))
// Each listed name fails once, in order; a name listed twice fails twice.
const failing = (t, file, names) => {
  const target = path.join(t.dir, file)
  fs.writeFileSync(target, names.map(name => `${name}\n`).join(''))
  return target
}
const LATEST = 'agent-plugin-latest'
const sortedZips = [...ZIPS].sort()
const CLAUDE = 'xaiku-claude.zip'
const expectFinished = t => {
  expect(assetsOf(t, LATEST)).toEqual(sortedZips)
  ZIPS.forEach(zip => expect(digestOf(t, LATEST, zip)).toBe(builtDigest(t.version, zip)))
}

describe('attach-release-assets.sh', () => {
  test('builds the real packages and attaches them to the version release and the latest release', () => {
    const t = setup({ realRepo: true })
    seedRelease(t, LATEST, { notes: notesFor('0.0.1'), assets: ZIPS })
    const res = run(t)
    expect(res.status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(assetsOf(t, LATEST)).toEqual(sortedZips)
    ZIPS.forEach(zip => expect(digestOf(t, LATEST, zip)).toBe(digestOf(t, t.tag, zip)))
    expect(notesOf(t, LATEST)).toBe(notesFor(PACKAGE_VERSION))
  })

  test('records the version on the latest release before replacing its packages', () => {
    const t = setup()
    seedRelease(t, LATEST, { notes: notesFor('0.0.1'), assets: ZIPS })
    run(t)
    const calls = ghCalls(t)
    const claim = calls.findIndex(line => line.startsWith(`gh release edit ${LATEST}`))
    const upload = calls.findIndex(line => line.startsWith(`gh release upload ${LATEST}`))
    expect(claim).toBeGreaterThan(-1)
    expect(claim).toBeLessThan(upload)
  })

  test('creates the latest release for a stable version when it does not exist, never as the repo latest', () => {
    const t = setup()
    expect(run(t).status).toBe(0)
    const create = ghCalls(t).find(line => line.startsWith('gh release create'))
    expect(create).toMatch(/^gh release create agent-plugin-latest .*--latest=false/)
    expect(notesOf(t, LATEST)).toBe(notesFor(t.version))
    expectFinished(t)
  })

  describe('replacing the latest packages', () => {
    const seeded = () => {
      const t = setup()
      seedRelease(t, LATEST, { notes: notesFor('0.0.1'), assets: ZIPS })
      return t
    }
    const expectOldDownloadsWork = t =>
      ZIPS.forEach(zip => expect(digestOf(t, LATEST, zip)).toBe(oldDigest(zip)))

    test('uploads the new file, sets the old one aside, renames, and only then removes the old one', () => {
      const t = seeded()
      expect(run(t).status).toBe(0)
      const calls = ghCalls(t)
      expect(uploadsTo(t, LATEST).some(line => line.includes('--clobber'))).toBe(false)
      ZIPS.forEach(zip => {
        const at = find => calls.findIndex(find)
        const upload = at(
          l => l.startsWith(`gh release upload ${LATEST}`) && l.includes(staged(zip))
        )
        const aside = at(l => l.startsWith('gh api') && l.endsWith(`name=${backup(zip)}`))
        const rename = at(l => l.startsWith('gh api') && l.endsWith(`name=${zip}`))
        const remove = at(l => l === `gh release delete-asset ${LATEST} ${backup(zip)} --yes`)
        expect(upload).toBeGreaterThan(-1)
        expect(upload).toBeLessThan(aside)
        expect(aside).toBeLessThan(rename)
        expect(rename).toBeLessThan(remove)
        expect(calls).not.toContain(`gh release delete-asset ${LATEST} ${zip} --yes`)
      })
      expectFinished(t)
    })

    test('a failed upload leaves both downloads working, and a rerun finishes', () => {
      const t = seeded()
      const res = run(t, { FAIL_UPLOAD_OF: failing(t, 'uploads', [staged(CLAUDE)]) })
      expect(res.status).not.toBe(0)
      expect(assetsOf(t, LATEST)).toEqual(sortedZips)
      expectOldDownloadsWork(t)
      expect(notesOf(t, LATEST)).toBe(notesFor(t.version))
      expect(run(t).status).toBe(0)
      expectFinished(t)
    })

    test('a failed rename puts the old download back and keeps the uploaded replacement', () => {
      const t = seeded()
      const res = run(t, { FAIL_RENAME_TO: failing(t, 'renames', [CLAUDE]) })
      expect(res.status).not.toBe(0)
      expect(assetsOf(t, LATEST)).toEqual([...sortedZips, staged(CLAUDE)].sort())
      expectOldDownloadsWork(t)
      expect(digestOf(t, LATEST, staged(CLAUDE))).toBe(builtDigest(t.version, CLAUDE))
    })

    test('recovery after a failed rename reuses the uploaded replacement instead of deleting it', () => {
      const t = seeded()
      run(t, { FAIL_RENAME_TO: failing(t, 'renames', [CLAUDE]) })
      const mark = ghCalls(t).length
      expect(run(t).status).toBe(0)
      const second = callsSince(t, mark)
      expect(second.some(line => line.includes(staged(CLAUDE)))).toBe(false)
      expectFinished(t)
    })

    test('a second failure during recovery still leaves both downloads working', () => {
      const t = seeded()
      const failRename = () => ({ FAIL_RENAME_TO: failing(t, 'renames', [CLAUDE]) })
      expect(run(t, failRename()).status).not.toBe(0)
      expect(run(t, failRename()).status).not.toBe(0)
      expect(assetsOf(t, LATEST)).toEqual([...sortedZips, staged(CLAUDE)].sort())
      expectOldDownloadsWork(t)
      const uploads = failing(t, 'uploads', [staged('xaiku-chatgpt.zip')])
      expect(run(t, { FAIL_UPLOAD_OF: uploads }).status).not.toBe(0)
      expect(digestOf(t, LATEST, CLAUDE)).toBe(builtDigest(t.version, CLAUDE))
      expect(digestOf(t, LATEST, 'xaiku-chatgpt.zip')).toBe(oldDigest('xaiku-chatgpt.zip'))
      expect(run(t).status).toBe(0)
      expectFinished(t)
    })

    // The rename and the attempt to put the old file back both fail: the same state a run
    // killed between the two renames leaves behind.
    test('a run cut off between the two renames keeps the old file, and a rerun restores it first', () => {
      const t = seeded()
      const res = run(t, { FAIL_RENAME_TO: failing(t, 'renames', [CLAUDE, CLAUDE]) })
      expect(res.status).not.toBe(0)
      expect(res.stderr).toMatch(/xaiku-claude\.prev\.zip/)
      expect(assetsOf(t, LATEST)).toEqual(
        ['xaiku-chatgpt.zip', backup(CLAUDE), staged(CLAUDE)].sort()
      )
      expect(digestOf(t, LATEST, backup(CLAUDE))).toBe(oldDigest(CLAUDE))
      const mark = ghCalls(t).length
      expect(run(t).status).toBe(0)
      const firstChange = callsSince(t, mark).find(line => !line.includes(' view '))
      expect(firstChange).toMatch(/^gh api .* name=xaiku-claude\.zip$/)
      expectFinished(t)
    })

    test('a failed clean-up does not stop the other package, and the next run clears the leftover', () => {
      const t = seeded()
      const res = run(t, { FAIL_DELETE_OF: failing(t, 'deletes', [backup(CLAUDE)]) })
      expect(res.status).toBe(0)
      expect(res.stderr).toMatch(/xaiku-claude\.prev\.zip/)
      expect(assetsOf(t, LATEST)).toEqual([...sortedZips, backup(CLAUDE)].sort())
      ZIPS.forEach(zip => expect(digestOf(t, LATEST, zip)).toBe(builtDigest(t.version, zip)))
      expect(run(t).status).toBe(0)
      expectFinished(t)
    })

    test('clears a staged file from another version and a backup left by a finished swap', () => {
      const t = setup()
      seedRelease(t, LATEST, {
        notes: notesFor('0.0.1'),
        assets: [
          ...ZIPS,
          { name: staged(CLAUDE), digest: builtDigest('0.0.1', CLAUDE) },
          { name: backup(CLAUDE), digest: sha256('older still') },
        ],
      })
      expect(run(t).status).toBe(0)
      expect(ghCalls(t)).not.toContain(`gh release delete-asset ${LATEST} ${CLAUDE} --yes`)
      expectFinished(t)
    })

    test('a broken staged file is uploaded again, never renamed into place', () => {
      const t = setup()
      seedRelease(t, LATEST, {
        notes: notesFor('0.0.1'),
        assets: [
          ...ZIPS,
          { name: staged(CLAUDE), digest: builtDigest(PACKAGE_VERSION, CLAUDE), state: 'starter' },
        ],
      })
      expect(run(t).status).toBe(0)
      expect(uploadsTo(t, LATEST).filter(line => line.includes(staged(CLAUDE)))).toHaveLength(1)
      expectFinished(t)
    })

    test('a stale release puts a missing download back but never promotes its own packages', () => {
      const t = setup()
      seedRelease(t, LATEST, {
        notes: notesFor('99.0.0'),
        assets: [
          old('xaiku-chatgpt.zip'),
          { name: backup(CLAUDE), digest: oldDigest(CLAUDE) },
          { name: staged(CLAUDE), digest: builtDigest('99.0.0', CLAUDE) },
        ],
      })
      expect(run(t).status).toBe(0)
      expect(uploadsTo(t, LATEST)).toEqual([])
      expect(notesOf(t, LATEST)).toBe(notesFor('99.0.0'))
      expect(digestOf(t, LATEST, CLAUDE)).toBe(oldDigest(CLAUDE))
      expect(digestOf(t, LATEST, staged(CLAUDE))).toBe(builtDigest('99.0.0', CLAUDE))
    })

    test('running again for packages that are already the latest changes nothing', () => {
      const t = setup()
      seedRelease(t, t.tag, { assets: ZIPS })
      seedRelease(t, LATEST, {
        notes: notesFor(t.version),
        assets: ZIPS.map(zip => ({ name: zip, digest: builtDigest(t.version, zip) })),
      })
      expect(run(t).status).toBe(0)
      expect(ghCalls(t).filter(line => /upload|delete-asset|^gh api/.test(line))).toEqual([])
      expectFinished(t)
    })
  })

  test('a prerelease attaches its own packages but never creates the latest release', () => {
    const t = setup({ version: '0.2.0-beta.0' })
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(ghCalls(t).some(line => line.includes(LATEST) && !line.includes('view'))).toBe(false)
    expect(notesOf(t, LATEST)).toBeNull()
  })

  test('a prerelease never replaces stable latest packages', () => {
    const t = setup({ version: '0.3.0-beta.0' })
    seedRelease(t, LATEST, { notes: notesFor('0.2.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, LATEST)).toEqual([])
    expect(notesOf(t, LATEST)).toBe(notesFor('0.2.0'))
  })

  test('a stale run attaches its own release but leaves newer latest packages alone', () => {
    const t = setup()
    seedRelease(t, LATEST, { notes: notesFor('99.0.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(ghCalls(t).filter(l => l.includes(LATEST) && !l.includes(' view '))).toEqual([])
    expect(notesOf(t, LATEST)).toBe(notesFor('99.0.0'))
  })

  test('refuses to replace latest packages whose version cannot be read', () => {
    const t = setup()
    seedRelease(t, LATEST, { notes: 'Edited by hand.', assets: ZIPS })
    const res = run(t)
    expect(res.status).not.toBe(0)
    expect(res.stdout + res.stderr).toMatch(/cannot tell which version/)
    expect(uploadsTo(t, LATEST)).toEqual([])
    expect(notesOf(t, LATEST)).toBe('Edited by hand.')
  })

  test('a failed lookup of the latest release stops the run instead of creating one', () => {
    const t = setup()
    const res = run(t, { LATEST_LOOKUP_FAILS: '1' })
    expect(res.status).not.toBe(0)
    expect(res.stderr).toMatch(/HTTP 502/)
    expect(ghCalls(t).some(line => line.startsWith('gh release create'))).toBe(false)
    expect(uploadsTo(t, LATEST)).toEqual([])
  })

  test('recovery does not replace packages the version release already has', () => {
    const t = setup()
    seedRelease(t, t.tag, { assets: ZIPS })
    seedRelease(t, LATEST, { notes: notesFor(t.version), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([])
  })

  test('recovery attaches only the package the version release is missing', () => {
    const t = setup()
    seedRelease(t, t.tag, { assets: [CLAUDE] })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([
      `gh release upload ${t.tag} packages/agent-plugin/dist/xaiku-chatgpt.zip`,
    ])
  })

  test('recovery replaces only a version file GitHub reports as broken', () => {
    const t = setup()
    seedRelease(t, t.tag, {
      assets: [CLAUDE, { name: 'xaiku-chatgpt.zip', state: 'starter', size: 0 }],
    })
    expect(run(t).status).toBe(0)
    expect(uploadsTo(t, t.tag)).toEqual([
      `gh release upload ${t.tag} packages/agent-plugin/dist/xaiku-chatgpt.zip --clobber`,
    ])
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
  })

  test('a prerelease that lost its packages gets them back without being promoted', () => {
    const t = setup({ version: '0.2.0-beta.1' })
    seedRelease(t, LATEST, { notes: notesFor('0.1.0'), assets: ZIPS })
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expect(notesOf(t, LATEST)).toBe(notesFor('0.1.0'))
  })

  test('a failed upload to the version release fails the run, and running it again finishes', () => {
    const t = setup()
    const res = run(t, { FAIL_UPLOAD_OF: failing(t, 'uploads', [CLAUDE]) })
    expect(res.status).not.toBe(0)
    expect(ghCalls(t).some(line => line.includes(LATEST))).toBe(false)
    expect(run(t).status).toBe(0)
    expect(assetsOf(t, t.tag)).toEqual(sortedZips)
    expectFinished(t)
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

  // The "Check the version" step's script, exactly as GitHub would run it.
  const versionCheck = () => {
    const lines = recovery.split('\n')
    const start = lines.findIndex(line => line.includes('name: Check the version'))
    const run = lines.findIndex((line, i) => i > start && /^\s+run: \|$/.test(line))
    const indent = lines[run + 1].match(/^\s*/)[0]
    const body = []
    for (let i = run + 1; i < lines.length && lines[i].startsWith(indent); i++) {
      body.push(lines[i].slice(indent.length))
    }
    return body.join('\n')
  }
  const workflowAccepts = version =>
    spawnSync('bash', ['-eo', 'pipefail', '-c', versionCheck()], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, VERSION: version },
    }).status === 0

  const VALID = ['0.2.0', '10.20.30', '0.2.0-beta.0', '1.0.0-rc.1', '1.0.0-alpha']
  const MALFORMED = [
    '',
    'latest',
    '0.2',
    'v0.2.0',
    '01.2.3',
    '0.2.0-',
    '0.2.0-beta..1',
    '0.2.0-beta_1',
    '0.2.0+build',
    '0.2.0 ',
    '0.2.0\n0.3.0',
    '0.2.0;echo x',
    '../0.2.0',
  ]

  test.each(VALID)('the recovery workflow accepts %p, and so does the script', version => {
    expect(workflowAccepts(version)).toBe(true)
    expect(latestDecision(null, version)).not.toBe('refuse')
  })

  test.each(MALFORMED)('the recovery workflow rejects %p, and so does the script', version => {
    expect(workflowAccepts(version)).toBe(false)
    expect(latestDecision(null, version)).toBe('refuse')
  })

  test('the recovery workflow checks the version before it checks out the fully named tag', () => {
    const check = recovery.indexOf('name: Check the version')
    const checkout = recovery.indexOf('uses: actions/checkout')
    expect(check).toBeGreaterThan(-1)
    expect(check).toBeLessThan(checkout)
    expect(recovery).toContain("ref: 'refs/tags/@xaiku/agent-plugin@${{ inputs.version }}'")
    const lines = recovery.split('\n')
    const firstStep = lines.findIndex(line => /^\s+steps:/.test(line))
    lines.slice(firstStep).forEach(line => {
      if (!/^\s+(ref|VERSION|GH_TOKEN):/.test(line)) expect(line).not.toContain('${{')
    })
  })
})
