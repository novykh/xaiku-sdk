const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const PKG_ROOT = path.join(__dirname, '..')
const PACKAGE_NAME = 'xaiku'

const copy = (from, to) => fs.cpSync(from, to, { recursive: true })

const freshDir = dir => {
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
}

// A ZIP records each entry's date and the order entries were added. Both are pinned so the same
// source always gives the same bytes: the release script tells packages apart by their sha256.
const PACKED_AT = new Date('2026-01-01T00:00:00Z')

const entriesUnder = (cwd, entry) => {
  const children = fs.statSync(path.join(cwd, entry)).isDirectory()
    ? fs
        .readdirSync(path.join(cwd, entry))
        .sort()
        .flatMap(name => entriesUnder(cwd, path.join(entry, name)))
    : []
  return [entry, ...children]
}

const zip = (cwd, zipPath, entry) => {
  fs.rmSync(zipPath, { force: true })
  const entries = entriesUnder(cwd, entry)
  entries.forEach(name => fs.utimesSync(path.join(cwd, name), PACKED_AT, PACKED_AT))
  execFileSync('zip', ['-qX', zipPath, '-@'], {
    cwd,
    input: entries.join('\n'),
    env: { ...process.env, TZ: 'UTC' },
  })
}

const buildPackages = ({ outDir }) => {
  const claudeManifest = JSON.parse(
    fs.readFileSync(path.join(PKG_ROOT, '.claude-plugin', 'plugin.json'), 'utf8')
  )

  const claudeParent = path.join(outDir, 'claude')
  const chatgptParent = path.join(outDir, 'chatgpt')
  const claudeDir = path.join(claudeParent, PACKAGE_NAME)
  const chatgptDir = path.join(chatgptParent, PACKAGE_NAME)
  const claudeZip = path.join(outDir, 'xaiku-claude.zip')
  const chatgptZip = path.join(outDir, 'xaiku-chatgpt.zip')

  freshDir(claudeParent)
  freshDir(chatgptParent)

  copy(path.join(PKG_ROOT, '.claude-plugin'), path.join(claudeDir, '.claude-plugin'))
  copy(path.join(PKG_ROOT, '.mcp.json'), path.join(claudeDir, '.mcp.json'))
  copy(path.join(PKG_ROOT, 'skills'), path.join(claudeDir, 'skills'))
  copy(path.join(PKG_ROOT, 'claude-chat', 'README.md'), path.join(claudeDir, 'README.md'))
  copy(path.join(PKG_ROOT, 'LICENSE'), path.join(claudeDir, 'LICENSE'))

  const chatgptManifest = JSON.parse(
    fs.readFileSync(path.join(PKG_ROOT, 'chatgpt', 'plugin.json'), 'utf8')
  )
  chatgptManifest.version = claudeManifest.version
  fs.mkdirSync(chatgptDir, { recursive: true })
  fs.writeFileSync(
    path.join(chatgptDir, 'plugin.json'),
    `${JSON.stringify(chatgptManifest, null, 2)}\n`
  )
  copy(path.join(PKG_ROOT, 'chatgpt', 'mcp.json'), path.join(chatgptDir, 'mcp.json'))
  copy(
    path.join(PKG_ROOT, '.claude-plugin', 'icon.png'),
    path.join(chatgptDir, 'assets', 'logo.png')
  )
  copy(path.join(PKG_ROOT, 'skills'), path.join(chatgptDir, 'skills'))
  copy(path.join(PKG_ROOT, 'LICENSE'), path.join(chatgptDir, 'LICENSE'))

  // Claude uploads "a zip of the folder"; OpenAI wants plugin.json "at the ZIP root".
  zip(claudeParent, claudeZip, PACKAGE_NAME)
  zip(chatgptDir, chatgptZip, '.')

  return { claudeDir, chatgptDir, claudeZip, chatgptZip }
}

if (require.main === module) {
  buildPackages({ outDir: path.join(PKG_ROOT, 'dist') })
}

module.exports = { buildPackages }
