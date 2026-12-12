const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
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
})
