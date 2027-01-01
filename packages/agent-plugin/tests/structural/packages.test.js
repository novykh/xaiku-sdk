const crypto = require('node:crypto')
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

const SECRET_SHAPES = [
  /\b[sr]k_(live|test)_[A-Za-z0-9]{8,}/i,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/,
  /\bclient_secret\b/i,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\b(access|refresh)_token["'\s:=]+[A-Za-z0-9._-]{16,}/i,
]
const looksLikeSecret = text => SECRET_SHAPES.some(shape => shape.test(text))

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
    expect(sourceSkills).toHaveLength(16)
    sourceSkills.forEach(skill => {
      const built = fs.readFileSync(path.join(dir, 'skills', skill, 'SKILL.md'))
      const source = fs.readFileSync(path.join(SKILLS_DIR, skill, 'SKILL.md'))
      expect(built.equals(source)).toBe(true)
    })
    expect(fs.readdirSync(path.join(dir, 'skills'))).toHaveLength(16)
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

  test('chatgpt sign-in asks for the email that company workspaces check', () => {
    const { mcpServers } = readJson(path.join(result.chatgptDir, 'mcp.json'))
    const { baseScopes } = mcpServers.xaiku.extensions['com.openai'].auth
    expect(baseScopes).toEqual(['openid', 'email', 'profile'])
  })

  test('chatgpt listing carries support and terms links and starter prompts', () => {
    const { interface: ui } = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions[
      'com.openai'
    ]
    expect(ui.supportURL).toBe('https://xaiku.com/support')
    expect(ui.termsOfServiceURL).toBe('https://xaiku.com/terms')
    expect(Array.isArray(ui.defaultPrompt)).toBe(true)
    expect(ui.defaultPrompt.length).toBeGreaterThanOrEqual(1)
    expect(ui.defaultPrompt.length).toBeLessThanOrEqual(3)
    expect(new Set(ui.defaultPrompt).size).toBe(ui.defaultPrompt.length)
    ui.defaultPrompt.forEach(prompt => {
      expect(prompt.length).toBeLessThanOrEqual(128)
      expect(prompt).not.toContain('@')
    })
  })

  test('chatgpt package carries 5 positive and 3 negative review cases and release notes', () => {
    const openai = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions['com.openai']
    const { positive, negative } = openai.review.test_cases
    const knownTools = Object.keys(require('./contract.json').tools)
    expect(positive).toHaveLength(5)
    expect(negative).toHaveLength(3)
    positive.forEach(c => {
      expect(Object.keys(c).sort()).toEqual(
        ['description', 'expected_behavior', 'prompt', 'tools_triggered'].sort()
      )
      c.tools_triggered.split(', ').forEach(tool => expect(knownTools).toContain(tool))
    })
    negative.forEach(c => expect(Object.keys(c).sort()).toEqual(['description', 'prompt']))
    expect(openai.review).not.toHaveProperty('test_credentials')
    expect(openai.review).not.toHaveProperty('reviewer_instructions')
    expect(openai.publication.release_notes.length).toBeGreaterThan(20)
  })

  test('chatgpt review cases list the tools a real run needs first', () => {
    const { positive } = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions[
      'com.openai'
    ].review.test_cases
    positive.forEach(({ prompt, tools_triggered }) => {
      const tools = tools_triggered.split(', ')
      const before = (first, then) =>
        !tools.includes(then) ||
        (tools.includes(first) && tools.indexOf(first) < tools.indexOf(then))
      expect({ prompt, first: tools[0] }).toEqual({ prompt, first: 'xaiku_list_orgs' })
      expect({ prompt, ok: before('xaiku_update_experiment', 'xaiku_generate_variants') }).toEqual({
        prompt,
        ok: true,
      })
      expect({ prompt, ok: before('xaiku_list_experiments', 'xaiku_get_analytics') }).toEqual({
        prompt,
        ok: true,
      })
      expect({ prompt, ok: before('xaiku_list_experiments', 'xaiku_promote_winner') }).toEqual({
        prompt,
        ok: true,
      })
    })
  })

  test('the claude package README says where it connects and what it sends', () => {
    const readme = fs.readFileSync(path.join(result.claudeDir, 'README.md'), 'utf8')
    expect(readme).toContain('https://mcp.xaiku.com')
    expect(readme).toContain('https://xaiku.com/privacy-policy')
    expect(readme).toMatch(/sends/i)
    expect(readme).toMatch(/gets back|receives/i)
    expect(readme).toMatch(/nothing else/i)
    expect(readme).not.toMatch(/tracks which one wins/i)
  })

  test('chatgpt review cases follow what the guides actually do', () => {
    const openai = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions['com.openai']
    const { positive } = openai.review.test_cases
    const byPrompt = text => positive.find(c => c.prompt.includes(text))
    const tools = c => c.tools_triggered.split(', ')

    const subjects = byPrompt('compare two subject lines')
    expect(tools(subjects)).toContain('xaiku_create_variant')
    expect(tools(subjects)).not.toContain('xaiku_analyze_variant')
    expect(byPrompt('Google Ads').expected_behavior).toMatch(/asks for weekly traffic/i)
    positive
      .filter(c => /\bad\b|ads|email/i.test(c.prompt) && /no clear winner/i.test(c.prompt))
      .forEach(c => expect(c.expected_behavior).toMatch(/website/i))
    expect(openai.interface.longDescription).not.toMatch(/tracks which one wins/i)
    expect(readJson(path.join(result.chatgptDir, 'plugin.json')).description).not.toMatch(
      /tracks which one wins/i
    )
  })

  test('review cases that depend on how a test was published read the method first', () => {
    const { positive } = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions[
      'com.openai'
    ].review.test_cases
    const branching = positive.filter(c => /by hand|on the website/i.test(c.expected_behavior))
    expect(branching.length).toBeGreaterThan(0)
    branching.forEach(c =>
      expect({ prompt: c.prompt, tools: c.tools_triggered }).toEqual({
        prompt: c.prompt,
        tools: expect.stringMatching(/xaiku_get_integration|xaiku_get_experiment/),
      })
    )
  })

  test('negative review cases expect only what the guides tell the assistant to do', () => {
    const { negative } = readJson(path.join(result.chatgptDir, 'plugin.json')).extensions[
      'com.openai'
    ].review.test_cases
    const guides = fs
      .readdirSync(path.join(__dirname, '..', '..', 'skills'))
      .map(name =>
        fs.readFileSync(path.join(__dirname, '..', '..', 'skills', name, 'SKILL.md'), 'utf8')
      )
      .join('\n')
    negative
      .filter(c => /support/i.test(c.description))
      .forEach(() => expect(guides).toMatch(/xaiku\.com\/support/))
    const deletion = negative.find(c => /delete my xaiku account/i.test(c.prompt))
    expect(guides).toMatch(/delete (their|the user's|a) xaiku account/i)
    expect(deletion.description).toMatch(/cannot/i)
  })

  test('the secret check flags real key shapes and ignores prose', () => {
    expect(looksLikeSecret('SK_LIVE_51Habc123def456ghi789')).toBe(true)
    expect(looksLikeSecret('Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.abc.def')).toBe(true)
    expect(looksLikeSecret('"client_secret": "x"')).toBe(true)
    expect(looksLikeSecret('-----BEGIN RSA PRIVATE KEY-----')).toBe(true)
    expect(looksLikeSecret('access_token=abcdefghijklmnop1234')).toBe(true)
    expect(looksLikeSecret('Keep your API key secret.')).toBe(false)
    expect(looksLikeSecret('Pass the token from the sign-in step.')).toBe(false)
  })

  test.each([['claude'], ['chatgpt']])('%s package holds no secrets', name => {
    listFiles(result[`${name}Dir`])
      .filter(entry => !entry.name.endsWith('.png'))
      .forEach(entry => {
        const text = fs.readFileSync(path.join(entry.parentPath, entry.name), 'utf8')
        expect({ file: entry.name, secret: looksLikeSecret(text) }).toEqual({
          file: entry.name,
          secret: false,
        })
      })
  })

  // Claude uploads "a zip of the folder"; OpenAI wants plugin.json "at the ZIP root".
  test('the claude zip holds the xaiku folder and the chatgpt zip has plugin.json at its root', () => {
    expect(zipTopLevel(result.claudeZip)).toEqual(['xaiku'])
    expect(zipTopLevel(result.chatgptZip)).toEqual(
      expect.arrayContaining(['plugin.json', 'mcp.json', 'skills', 'assets'])
    )
    expect(zipTopLevel(result.chatgptZip)).not.toContain('xaiku')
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
    expect(readme).not.toMatch(/terminal|pnpm|claude plugin|(^|[\s`(])\/mcp\b|npm /i)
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

// The release script recognises a package it already uploaded by its sha256, so the same source
// has to give the same bytes whenever and wherever it is built.
test('building the same source twice gives byte-identical packages', async () => {
  const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  const first = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-pkg-a-'))
  const second = fs.mkdtempSync(path.join(os.tmpdir(), 'xaiku-pkg-b-'))
  const a = buildPackages({ outDir: first })
  await new Promise(resolve => setTimeout(resolve, 2100))
  const b = buildPackages({ outDir: second })
  expect(sha(b.claudeZip)).toBe(sha(a.claudeZip))
  expect(sha(b.chatgptZip)).toBe(sha(a.chatgptZip))
})
