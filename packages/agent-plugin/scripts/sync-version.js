const fs = require('node:fs')
const path = require('node:path')

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)

const syncVersion = ({
  pkgRoot = path.join(__dirname, '..'),
  repoRoot = path.join(__dirname, '..', '..', '..'),
} = {}) => {
  const { version } = readJson(path.join(pkgRoot, 'package.json'))

  const pluginFile = path.join(pkgRoot, '.claude-plugin', 'plugin.json')
  const plugin = readJson(pluginFile)
  const marketFile = path.join(repoRoot, '.claude-plugin', 'marketplace.json')
  const market = readJson(marketFile)
  if (!market.plugins.some(entry => entry.name === 'xaiku'))
    throw new Error(`No xaiku plugin entry in the marketplace file ${marketFile}`)

  writeJson(pluginFile, { ...plugin, version })
  const plugins = market.plugins.map(entry =>
    entry.name === 'xaiku' ? { ...entry, version } : entry
  )
  writeJson(marketFile, { ...market, plugins })

  return version
}

module.exports = { syncVersion }

if (require.main === module) syncVersion()
