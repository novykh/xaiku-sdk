const fs = require('node:fs')
const path = require('node:path')

const workflow = fs.readFileSync(
  path.join(__dirname, '..', '..', '..', '..', '.github', 'workflows', 'release.yml'),
  'utf8'
)
const attachStep = workflow.split('\n      - name: ').find(step => step.startsWith('Attach'))

test('the release workflow attaches both assistant packages after a plugin release', () => {
  expect(attachStep).toBeDefined()
  expect(attachStep).toContain("if: steps.changesets.outputs.published == 'true'")
  expect(attachStep).toContain('PUBLISHED: ${{ steps.changesets.outputs.publishedPackages }}')
  expect(attachStep).toContain('select(.name == "@xaiku/agent-plugin")')
  expect(attachStep).toContain('pnpm --filter @xaiku/agent-plugin run build:packages')
  expect(attachStep).toContain(
    'gh release upload "@xaiku/agent-plugin@$version" xaiku-claude.zip xaiku-chatgpt.zip --clobber'
  )
})

test('the rolling latest release keeps the stable download link and never becomes the repo latest', () => {
  expect(attachStep).toContain('gh release create agent-plugin-latest')
  expect(attachStep).toContain('--latest=false')
  expect(attachStep).toContain(
    'gh release upload agent-plugin-latest xaiku-claude.zip xaiku-chatgpt.zip --clobber'
  )
})

test('the attach step runs after the changesets step', () => {
  expect(workflow.indexOf('id: changesets')).toBeLessThan(workflow.indexOf('- name: Attach'))
})
