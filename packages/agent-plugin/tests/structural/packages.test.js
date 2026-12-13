const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { buildPackages } = require('../../scripts/build-packages')

const PKG_ROOT = path.join(__dirname, '..', '..')
const SKILLS_DIR = path.join(PKG_ROOT, 'skills')

const listFiles = dir =>
  fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile())

const listEntries = dir => fs.readdirSync(dir, { recursive: true })

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))

const zipTopLevel = zipPath => [
  ...new Set(
    execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map(entry => entry.split('/')[0])
  ),
]

describe('built packages', () => {
  let outDir
  let result

  beforeAll(() => {
    outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-pkg-'))
    result = buildPackages({ outDir })
  })

  afterAll(() => {
    fs.rmSync(outDir, { recursive: true, force: true })
  })

  const sourceSkills = fs.readdirSync(SKILLS_DIR)

  test.each([
    ['claude', () => result.claudeDir],
    ['chatgpt', () => result.chatgptDir],
  ])('%s package holds every guide byte-identical to the source', (_name, getDir) => {
    const dir = getDir()
    expect(sourceSkills).toHaveLength(15)
    sourceSkills.forEach(skill => {
      const built = fs.readFileSync(path.join(dir, 'skills', skill, 'SKILL.md'))
      const source = fs.readFileSync(path.join(SKILLS_DIR, skill, 'SKILL.md'))
      expect(built.equals(source)).toBe(true)
    })
    expect(fs.readdirSync(path.join(dir, 'skills'))).toHaveLength(15)
  })

  test.each([
    ['claude', () => result.claudeDir],
    ['chatgpt', () => result.chatgptDir],
  ])('%s package contains no hooks entry', (_name, getDir) => {
    const hooks = listEntries(getDir()).filter(entry => entry.split(path.sep).includes('hooks'))
    expect(hooks).toEqual([])
  })

  test.each([
    ['claude', () => result.claudeDir],
    ['chatgpt', () => result.chatgptDir],
  ])('%s package carries the license', (_name, getDir) => {
    expect(fs.existsSync(path.join(getDir(), 'LICENSE'))).toBe(true)
  })

  test('claude package has the plugin manifest and the xaiku connection', () => {
    const dir = result.claudeDir
    expect(readJson(path.join(dir, '.claude-plugin', 'plugin.json')).name).toBe('xaiku')
    expect(readJson(path.join(dir, '.mcp.json'))).toEqual({
      mcpServers: { xaiku: { type: 'http', url: 'https://mcp.xaiku.com' } },
    })
  })

  test('claude README has at least 40 words outside code blocks', () => {
    const readme = fs.readFileSync(path.join(result.claudeDir, 'README.md'), 'utf8')
    const prose = readme.replace(/```[\s\S]*?```/g, ' ')
    expect(prose.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(40)
  })

  test('chatgpt plugin.json matches the manifest rules', () => {
    const manifest = readJson(path.join(result.chatgptDir, 'plugin.json'))
    const claudeManifest = readJson(path.join(result.claudeDir, '.claude-plugin', 'plugin.json'))
    const { interface: ui } = manifest.extensions['com.openai']
    expect(manifest.name).toBe('xaiku')
    expect(manifest.version).toBe(claudeManifest.version)
    expect(manifest.description.length).toBeLessThanOrEqual(1024)
    expect(ui.shortDescription.length).toBeLessThanOrEqual(30)
    expect(ui.displayName).toBe('xaiku')
  })

  test('chatgpt mcp.json points at xaiku with its own sign-in page', () => {
    const { mcpServers } = readJson(path.join(result.chatgptDir, 'mcp.json'))
    const server = mcpServers.xaiku
    expect(server.type).toBe('streamable-http')
    expect(server.url).toBe('https://mcp.xaiku.com')
    const { auth } = server.extensions['com.openai']
    expect(auth.type).toBe('oauth')
    expect(auth.client).toEqual({ mode: 'cimd' })
  })

  test('chatgpt package holds no secrets', () => {
    listFiles(result.chatgptDir).forEach(entry => {
      const text = fs.readFileSync(path.join(entry.parentPath, entry.name), 'utf8')
      expect(text).not.toMatch(/secret|token=|sk_|pk_live/)
    })
  })

  test('each zip has exactly one top-level folder, xaiku', () => {
    expect(zipTopLevel(result.claudeZip)).toEqual(['xaiku'])
    expect(zipTopLevel(result.chatgptZip)).toEqual(['xaiku'])
  })

  test('a rebuild removes stale output', () => {
    const stale = path.join(outDir, 'claude', 'xaiku', 'hooks', 'x')
    fs.mkdirSync(path.dirname(stale), { recursive: true })
    fs.writeFileSync(stale, 'old')
    buildPackages({ outDir })
    expect(fs.existsSync(stale)).toBe(false)
  })
  test('the Claude package README is written for a marketer, with no commands', () => {
    const readme = fs.readFileSync(path.join(result.claudeDir, 'README.md'), 'utf8')
    expect(readme).not.toMatch(/```/)
    expect(readme).not.toMatch(/terminal|pnpm|claude plugin|\/mcp|npm /i)
    expect(readme.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(40)
  })
  test('both packages name novykh with the project contact address, never a personal one', () => {
    const contact = { name: 'novykh', email: 'halo@xaiku.com' }
    const claude = JSON.parse(
      fs.readFileSync(path.join(result.claudeDir, '.claude-plugin', 'plugin.json'), 'utf8')
    )
    const chatgpt = JSON.parse(fs.readFileSync(path.join(result.chatgptDir, 'plugin.json'), 'utf8'))
    expect(claude.author).toEqual(contact)
    expect(chatgpt.author).toEqual(contact)
    const market = fs.readFileSync(
      path.join(__dirname, '..', '..', '..', '..', '.claude-plugin', 'marketplace.json'),
      'utf8'
    )
    const rootPkg = fs.readFileSync(
      path.join(__dirname, '..', '..', '..', '..', 'package.json'),
      'utf8'
    )
    for (const text of [market, rootPkg, JSON.stringify(claude), JSON.stringify(chatgpt)])
      expect(text).not.toMatch(/@(gmail|yahoo|hotmail|outlook)\./)
    expect(JSON.parse(market).owner).toEqual(contact)
  })
  test('both packages carry the same square icon', () => {
    const source = fs.readFileSync(path.join(__dirname, '..', '..', '.claude-plugin', 'icon.png'))
    expect(source.readUInt32BE(16)).toBe(512)
    expect(source.readUInt32BE(20)).toBe(512)
    expect(
      fs.readFileSync(path.join(result.claudeDir, '.claude-plugin', 'icon.png')).equals(source)
    ).toBe(true)
    expect(fs.readFileSync(path.join(result.chatgptDir, 'assets', 'logo.png')).equals(source)).toBe(
      true
    )
    const chatgpt = JSON.parse(fs.readFileSync(path.join(result.chatgptDir, 'plugin.json'), 'utf8'))
    const { logo, composerIcon } = chatgpt.extensions['com.openai'].interface
    expect(logo).toBe('./assets/logo.png')
    expect(composerIcon).toBe('./assets/logo.png')
  })
})
