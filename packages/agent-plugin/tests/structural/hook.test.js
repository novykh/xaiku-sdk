const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const HOOK = path.join(__dirname, '..', '..', 'hooks', 'session-start.sh')
const PLUGIN_ROOT = path.join(__dirname, '..', '..')

const describeOrSkip = process.platform === 'win32' ? describe.skip : describe

describeOrSkip('session-start hook', () => {
  test('emits valid JSON with additionalContext', () => {
    const out = execFileSync(HOOK, [], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT },
      encoding: 'utf8',
    })
    const parsed = JSON.parse(out)
    expect(parsed.hookSpecificOutput?.hookEventName).toBe('SessionStart')
    expect(typeof parsed.hookSpecificOutput?.additionalContext).toBe('string')
    expect(parsed.hookSpecificOutput.additionalContext).toContain('using-xaiku')
  })

  test('does not claim xaiku is connected before sign-in', () => {
    const out = execFileSync(HOOK, [], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT },
      encoding: 'utf8',
    })
    const text = JSON.parse(out).hookSpecificOutput.additionalContext
    expect(text).not.toContain("xaiku's connected")
  })

  test('carries the first-message rules once, from the guide itself', () => {
    const out = execFileSync(HOOK, [], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT },
      encoding: 'utf8',
    })
    const text = JSON.parse(out).hookSpecificOutput.additionalContext
    expect(text.split('## First message')).toHaveLength(2)
    expect(fs.readFileSync(HOOK, 'utf8')).not.toContain('First-run note')
  })

  const readContext = env =>
    JSON.parse(
      execFileSync('/bin/bash', [HOOK], {
        env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT, ...env },
        encoding: 'utf8',
      })
    ).hookSpecificOutput.additionalContext

  // Claude Code shows only a short preview of anything over 10,000 characters:
  // https://code.claude.com/docs/en/hooks
  test('stays under the size Claude Code passes on whole', () => {
    expect(readContext().length).toBeLessThan(10000)
  })

  test('keeps everything but the failure messages, and says where those are', () => {
    const guide = fs.readFileSync(path.join(PLUGIN_ROOT, 'skills/using-xaiku/SKILL.md'), 'utf8')
    const text = readContext()
    const body = guide.slice(guide.indexOf('# using-xaiku'))
    const [before, rest] = body.split('## If a call fails\n')
    const after = rest.slice(rest.indexOf('\n## ') + 1)
    expect(text).toContain(before.trim())
    expect(text).toContain(after.trim())
    expect(text).toMatch(/## If a call fails\n\n.*`using-xaiku` skill/)
  })

  test('needs no python3', () => {
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-hook-'))
    try {
      ;['awk', 'cat', 'sed', 'tr', 'dirname'].forEach(tool => {
        const from = ['/usr/bin', '/bin'].map(d => path.join(d, tool)).find(fs.existsSync)
        fs.symlinkSync(from, path.join(bin, tool))
      })
      expect(readContext({ PATH: bin })).toBe(readContext())
    } finally {
      fs.rmSync(bin, { recursive: true })
    }
  })
})
