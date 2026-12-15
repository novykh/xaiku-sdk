const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const { mayReplaceLatest, recordedVersion } = require('../../scripts/may-replace-latest')

const REPO_ROOT = path.join(__dirname, '..', '..', '..', '..')
const SCRIPT = path.join(
  REPO_ROOT,
  'packages',
  'agent-plugin',
  'scripts',
  'attach-release-assets.sh'
)
const VERSION = require('../../package.json').version
const TAG = `@xaiku/agent-plugin@${VERSION}`
const ZIPS =
  'packages/agent-plugin/dist/xaiku-claude.zip packages/agent-plugin/dist/xaiku-chatgpt.zip'
const notesFor = version =>
  `Newest Claude and ChatGPT packages, built from @xaiku/agent-plugin@${version}.`

// Fake gh keeps the rolling release's notes in $STATE, so runs can be replayed in sequence.
const FAKE = {
  gh: `#!/usr/bin/env bash
echo "gh $*" >> "$CALLS"
notes() { while [ $# -gt 0 ]; do [ "$1" = "--notes" ] && { printf '%s' "$2"; return; }; shift; done; }
if [ "$1 $2" = "release upload" ]; then
  if [ -f "$FAIL_UPLOAD_ONCE" ]; then rm "$FAIL_UPLOAD_ONCE"; exit 1; fi
  if [ "$3" = "agent-plugin-latest" ] && [ -f "$FAIL_LATEST_UPLOAD_ONCE" ]; then rm "$FAIL_LATEST_UPLOAD_ONCE"; exit 1; fi
fi
if [ "$3" = "agent-plugin-latest" ]; then
  case "$2" in
    view) [ -f "$STATE" ] || exit 1; cat "$STATE" ;;
    create|edit) notes "$@" > "$STATE" ;;
  esac
fi
exit 0
`,
  git: `#!/usr/bin/env bash
echo "git $*" >> "$CALLS"
if [ "$1" = "rev-parse" ]; then echo "$HEAD_SHA"; exit 0; fi
if [ "$1" = "rev-list" ]; then echo "$TAG_SHA"; exit 0; fi
exit 0
`,
}

const setup = ({ latestNotes } = {}) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-attach-'))
  const bin = path.join(dir, 'bin')
  fs.mkdirSync(bin)
  Object.entries(FAKE).forEach(([name, body]) => {
    fs.writeFileSync(path.join(bin, name), body)
    fs.chmodSync(path.join(bin, name), 0o755)
  })
  const calls = path.join(dir, 'calls.txt')
  const state = path.join(dir, 'latest-notes.txt')
  fs.writeFileSync(calls, '')
  if (latestNotes !== undefined) fs.writeFileSync(state, latestNotes)
  return { dir, bin, calls, state }
}

const run = ({ bin, calls, state }, env = {}, args = [VERSION]) =>
  spawnSync('bash', [SCRIPT, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      HOME: process.env.HOME,
      CALLS: calls,
      STATE: state,
      HEAD_SHA: 'abc',
      TAG_SHA: 'abc',
      ...env,
    },
  })

const ghCalls = calls =>
  fs
    .readFileSync(calls, 'utf8')
    .split('\n')
    .filter(line => line.startsWith('gh '))
const uploads = calls => ghCalls(calls).filter(line => line.startsWith('gh release upload'))
const latestNotes = ({ state }) => (fs.existsSync(state) ? fs.readFileSync(state, 'utf8') : null)
const failOnce = (t, name) => {
  const file = path.join(t.dir, name)
  fs.writeFileSync(file, '')
  return file
}

describe('attach-release-assets.sh', () => {
  test('attaches both packages to the version release, then to the latest release', () => {
    const t = setup({ latestNotes: notesFor('0.0.1') })
    const res = run(t)
    expect(res.status).toBe(0)
    expect(uploads(t.calls)).toEqual([
      `gh release upload ${TAG} ${ZIPS} --clobber`,
      `gh release upload agent-plugin-latest ${ZIPS} --clobber`,
    ])
    expect(latestNotes(t)).toBe(notesFor(VERSION))
  })

  test('records the version on the latest release before replacing its packages', () => {
    const t = setup({ latestNotes: notesFor('0.0.1') })
    run(t)
    const calls = ghCalls(t.calls)
    const claim = calls.findIndex(line => line.startsWith('gh release edit agent-plugin-latest'))
    const upload = calls.findIndex(line => line.startsWith('gh release upload agent-plugin-latest'))
    expect(claim).toBeGreaterThan(-1)
    expect(claim).toBeLessThan(upload)
  })

  test('creates the latest release when it does not exist yet, never as the repo latest', () => {
    const t = setup()
    const res = run(t)
    expect(res.status).toBe(0)
    const create = ghCalls(t.calls).find(line => line.startsWith('gh release create'))
    expect(create).toMatch(/^gh release create agent-plugin-latest .*--latest=false/)
    expect(latestNotes(t)).toBe(notesFor(VERSION))
  })

  test('a failed upload fails the run, and running it again attaches the packages', () => {
    const t = setup({ latestNotes: notesFor('0.0.1') })
    const flag = failOnce(t, 'fail-once')
    expect(run(t, { FAIL_UPLOAD_ONCE: flag }).status).not.toBe(0)
    expect(ghCalls(t.calls).some(line => line.includes('agent-plugin-latest'))).toBe(false)

    fs.writeFileSync(t.calls, '')
    expect(run(t, { FAIL_UPLOAD_ONCE: flag }).status).toBe(0)
    expect(uploads(t.calls)).toHaveLength(2)
  })

  test('a run that fails while replacing the latest packages can be rerun for the same version', () => {
    const t = setup({ latestNotes: notesFor('0.0.1') })
    const flag = failOnce(t, 'fail-latest-once')
    expect(run(t, { FAIL_LATEST_UPLOAD_ONCE: flag }).status).not.toBe(0)
    expect(latestNotes(t)).toBe(notesFor(VERSION))

    fs.writeFileSync(t.calls, '')
    expect(run(t, { FAIL_LATEST_UPLOAD_ONCE: flag }).status).toBe(0)
    expect(uploads(t.calls)).toContain(`gh release upload agent-plugin-latest ${ZIPS} --clobber`)
  })

  test('a stale run attaches its own release but leaves newer latest packages alone', () => {
    const t = setup({ latestNotes: notesFor('99.0.0') })
    const res = run(t)
    expect(res.status).toBe(0)
    expect(uploads(t.calls)).toEqual([`gh release upload ${TAG} ${ZIPS} --clobber`])
    expect(ghCalls(t.calls).some(line => line.startsWith('gh release edit'))).toBe(false)
    expect(latestNotes(t)).toBe(notesFor('99.0.0'))
  })

  test('refuses to build from a checkout that is not the released tag', () => {
    const t = setup()
    const res = run(t, { HEAD_SHA: 'abc', TAG_SHA: 'def' })
    expect(res.status).not.toBe(0)
    expect(res.stderr).toMatch(/not the released source/)
    expect(uploads(t.calls)).toEqual([])
  })

  test('refuses a version that does not match the package', () => {
    const t = setup()
    const res = run(t, {}, ['9.9.9'])
    expect(res.status).not.toBe(0)
    expect(uploads(t.calls)).toEqual([])
  })
})

describe('mayReplaceLatest', () => {
  test.each([
    ['', '0.1.0', true],
    ['0.2.0', '0.3.0', true],
    ['0.3.0', '0.3.0', true],
    ['0.2.9', '0.10.0', true],
    ['0.3.0-beta.0', '0.3.0', true],
    ['0.3.0', '0.2.0', false],
    ['0.10.0', '0.9.9', false],
    ['0.2.0', '0.3.0-beta.0', false],
    ['0.3.0', '0.3.0-beta.0', false],
    ['0.2.0', 'latest', false],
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

  test('both workflows share one queue, so their runs never overlap or cancel each other', () => {
    const group = /concurrency:\n\s+group: xaiku-assistant-packages\n\s+cancel-in-progress: false/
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
