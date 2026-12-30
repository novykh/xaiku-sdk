const fs = require('node:fs')
const path = require('node:path')

const workflow = fs.readFileSync(
  path.join(__dirname, '..', '..', '..', '..', '.github', 'workflows', 'release.yml'),
  'utf8'
)
const attachStep = workflow.split('\n      - name: ').find(step => step.startsWith('Attach'))

// What the attach script does is tested by running it in attachReleaseAssets.test.js.
test('the release workflow attaches the packages only after a plugin release', () => {
  expect(attachStep).toBeDefined()
  expect(attachStep).toContain("if: steps.changesets.outputs.published == 'true'")
  expect(attachStep).toContain('PUBLISHED: ${{ steps.changesets.outputs.publishedPackages }}')
  expect(attachStep).toContain('select(.name == "@xaiku/agent-plugin")')
})

test('the attach step runs after the changesets step', () => {
  expect(workflow.indexOf('id: changesets')).toBeLessThan(workflow.indexOf('- name: Attach'))
})

test('the recovery workflow passes the version through the environment and checks its form', () => {
  const recovery = fs.readFileSync(
    path.join(
      __dirname,
      '..',
      '..',
      '..',
      '..',
      '.github',
      'workflows',
      'attach-assistant-packages.yml'
    ),
    'utf8'
  )
  const runLines = recovery
    .split('\n')
    .filter(line => /^\s+run:/.test(line) || /^\s{10}\S/.test(line))
  expect(runLines.join('\n')).not.toContain('${{ inputs.version }}"')
  expect(recovery).toContain('VERSION: ${{ inputs.version }}')
  // attachReleaseAssets.test.js runs this check against valid and malformed versions.
  expect(recovery).toContain('[[ ! "$VERSION" =~ $semver ]]')
})

// Publishing runs for all packages at once: one that rebuilt itself then left the others without types.
test('a release builds and checks everything once, before anything is published', () => {
  const root = path.join(__dirname, '..', '..', '..', '..')
  const scriptsOf = folder =>
    JSON.parse(fs.readFileSync(path.join(root, folder, 'package.json'), 'utf8')).scripts

  expect(scriptsOf('.').release).toBe(
    'pnpm clean && pnpm build && pnpm check:packages && changeset publish'
  )
  expect(workflow).not.toMatch(/^[^#\n]*(run|publish):.*changeset publish/m)
  expect(workflow).toContain('publish: pnpm run release')
  expect(workflow).toContain('run: pnpm run release')
  const onPublish = ['prepublish', 'prepublishOnly', 'prepack', 'prepare', 'publish']
  const packages = fs
    .readdirSync(path.join(root, 'packages'))
    .filter(name => fs.existsSync(path.join(root, 'packages', name, 'package.json')))
  packages.forEach(name => {
    const scripts = Object.keys(scriptsOf(path.join('packages', name)) ?? {})
    expect([name, scripts.filter(script => onPublish.includes(script))]).toEqual([name, []])
  })
})
