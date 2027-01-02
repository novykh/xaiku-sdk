// Without this, the experiment id only shifts the number, so picks in two experiments go together.
const scramble = hash => {
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b)
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35)
  return (hash ^ (hash >>> 16)) >>> 0
}

const hashGuid = (guid, experimentId) => {
  let hash = 0
  const combined = guid + experimentId

  for (let i = 0; i < combined.length; i++) {
    hash = (hash << 5) - hash + combined.charCodeAt(i)
    hash |= 0
  }

  return scramble(hash)
}

export default (variants, guid, experimentId) => {
  const totalWeight = variants.reduce((sum, v) => sum + (v.weight ?? 5), 0)
  const hashValue = hashGuid(guid, experimentId) % totalWeight
  let cumulativeWeight = 0

  const selected = variants.find(variant => {
    cumulativeWeight += variant.weight ?? 5
    return hashValue < cumulativeWeight
  })

  return {
    selected,
    control: selected.control ? selected : variants.find(variant => variant.control),
  }
}
