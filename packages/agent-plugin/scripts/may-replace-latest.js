// Decides whether a release may replace the packages on the rolling agent-plugin-latest release.
// Only a stable version at or above the one the latest release records may, so a stale or
// prerelease run never overwrites newer packages, and a failed run can be repeated.
const VERSION = /^(\d+)\.(\d+)\.(\d+)(-[0-9A-Za-z.-]+)?$/
const RECORDED = /built from @xaiku\/agent-plugin@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)\.$/m

const parse = version => {
  const match = VERSION.exec(version)
  return match && { core: match.slice(1, 4).map(Number), prerelease: Boolean(match[4]) }
}

const compare = (a, b) => {
  const i = a.core.findIndex((part, index) => part !== b.core[index])
  if (i !== -1) return a.core[i] - b.core[i]
  return Number(b.prerelease) - Number(a.prerelease)
}

const recordedVersion = notes => RECORDED.exec(notes)?.[1] ?? ''

const mayReplaceLatest = (recorded, candidate) => {
  const next = parse(candidate)
  if (!next || next.prerelease) return false
  if (!recorded) return true
  const current = parse(recorded)
  return Boolean(current) && compare(next, current) >= 0
}

module.exports = { mayReplaceLatest, recordedVersion }

if (require.main === module) {
  const [notes, candidate] = process.argv.slice(2)
  const recorded = recordedVersion(notes)
  if (mayReplaceLatest(recorded, candidate)) process.exit(0)
  console.log(
    `agent-plugin-latest has ${recorded || 'an unknown version'}; ${candidate} does not replace it.`
  )
  process.exit(1)
}
