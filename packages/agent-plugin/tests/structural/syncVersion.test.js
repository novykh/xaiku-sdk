const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { syncVersion } = require('../../scripts/sync-version')

const PKG_ROOT = path.join(__dirname, '..', '..')
const REPO_ROOT = path.join(PKG_ROOT, '..', '..')

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const writeJson = (file, value) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

describe('plugin version', () => {
  test('package, plugin manifest and marketplace entry carry the same version', () => {
    const pkg = readJson(path.join(PKG_ROOT, 'package.json'))
    const plugin = readJson(path.join(PKG_ROOT, '.claude-plugin', 'plugin.json'))
    const market = readJson(path.join(REPO_ROOT, '.claude-plugin', 'marketplace.json'))
    expect(plugin.version).toBe(pkg.version)
    expect(market.plugins.find(p => p.name === 'xaiku').version).toBe(pkg.version)
  })

  test('syncVersion writes the package version into both manifests and nothing else', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-sync-'))
    const pkgRoot = path.join(repoRoot, 'packages', 'agent-plugin')
    writeJson(path.join(pkgRoot, 'package.json'), { name: '@xaiku/agent-plugin', version: '0.2.0' })
    writeJson(path.join(pkgRoot, '.claude-plugin', 'plugin.json'), {
      name: 'xaiku',
      version: '0.1.0',
      description: 'kept',
    })
    writeJson(path.join(repoRoot, '.claude-plugin', 'marketplace.json'), {
      name: 'xaiku',
      plugins: [
        { name: 'other', version: '9.9.9' },
        { name: 'xaiku', version: '0.1.0', source: './packages/agent-plugin' },
      ],
    })

    expect(syncVersion({ pkgRoot, repoRoot })).toBe('0.2.0')

    expect(readJson(path.join(pkgRoot, '.claude-plugin', 'plugin.json'))).toEqual({
      name: 'xaiku',
      version: '0.2.0',
      description: 'kept',
    })
    const market = readJson(path.join(repoRoot, '.claude-plugin', 'marketplace.json'))
    expect(market.plugins).toEqual([
      { name: 'other', version: '9.9.9' },
      { name: 'xaiku', version: '0.2.0', source: './packages/agent-plugin' },
    ])
  })

  test('syncVersion fails loudly when the marketplace has no xaiku entry', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-sync-'))
    const pkgRoot = path.join(repoRoot, 'packages', 'agent-plugin')
    writeJson(path.join(pkgRoot, 'package.json'), { version: '0.2.0' })
    writeJson(path.join(pkgRoot, '.claude-plugin', 'plugin.json'), {
      name: 'xaiku',
      version: '0.1.0',
    })
    writeJson(path.join(repoRoot, '.claude-plugin', 'marketplace.json'), { plugins: [] })
    expect(() => syncVersion({ pkgRoot, repoRoot })).toThrow(/marketplace/)
    expect(readJson(path.join(pkgRoot, '.claude-plugin', 'plugin.json')).version).toBe('0.1.0')
  })
})
