// Decides what a release does to the rolling agent-plugin-latest release. Only a stable version
// at or above the one the latest release records replaces it, so a stale or prerelease run never
// overwrites newer packages, and a failed run can be repeated for the same version.
// Same rule as the "Check the version" step of attach-assistant-packages.yml.
const VERSION =
  /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/
const RECORDED = /built from @xaiku\/agent-plugin@(\S+)\.$/m

const parse = version => {
  const match = VERSION.exec(version)
  return match && { core: match.slice(1, 4).map(Number), prerelease: Boolean(match[4]) }
}

const compare = (a, b) => {
  const i = a.core.findIndex((part, index) => part !== b.core[index])
  if (i !== -1) return a.core[i] - b.core[i]
  return Number(b.prerelease) - Number(a.prerelease)
}

const recordedVersion = notes => {
  const version = RECORDED.exec(notes)?.[1] ?? ''
  return VERSION.test(version) ? version : ''
}

const mayReplaceLatest = (recorded, candidate) => {
  const next = parse(candidate)
  const current = parse(recorded)
  return Boolean(next && !next.prerelease && current) && compare(next, current) >= 0
}

// notes is null when the latest release does not exist yet.
// replace: update it; skip: leave it, nothing is wrong; refuse: a person has to look.
const latestDecision = (notes, candidate) => {
  const next = parse(candidate)
  if (!next) return 'refuse'
  if (next.prerelease) return 'skip'
  if (notes === null) return 'replace'
  const recorded = recordedVersion(notes)
  if (!recorded) return 'refuse'
  return mayReplaceLatest(recorded, candidate) ? 'replace' : 'skip'
}

module.exports = { latestDecision, mayReplaceLatest, recordedVersion }

const exitCodes = { replace: 0, skip: 10, refuse: 1 }
const reasons = {
  skip: (candidate, notes) =>
    `${candidate} does not replace agent-plugin-latest (${notes === null ? 'prerelease' : recordedVersion(notes) || 'unknown'}).`,
  refuse: candidate =>
    `agent-plugin-latest cannot tell which version it holds, or ${candidate} is not a version; fix its notes before replacing it.`,
}

if (require.main === module) {
  const [flag, value, candidate] = process.argv.slice(2)
  const notes = flag === '--missing' ? null : value
  const decision = latestDecision(notes, flag === '--missing' ? value : candidate)
  if (decision !== 'replace') {
    const target = flag === '--missing' ? value : candidate
    console.log(reasons[decision](target, notes))
  }
  process.exit(exitCodes[decision])
}
