import getGuid from '~/getGuid'
import selectVariant from './selectVariant'

const visitorCount = 20000
const experimentIds = ['6b2ffcbac3fea49593f4651d', '6b314bb1e9922f6daac82cf9', 'homepage']

const seededRandom = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const visit = guid => getGuid({ options: { guid }, storage: { get: () => null, set: () => {} } })

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const accountId = () =>
  `user_${Array.from({ length: 27 }, () => letters[Math.floor(Math.random() * 62)]).join('')}`

const visitors = {
  'new browsers': () => visit(),
  'signed-in accounts': () => visit(accountId()),
}

const withWeights = weights => weights.map((weight, index) => ({ id: index, weight }))

const countPicks = (variants, guids, experimentId) => {
  const counts = variants.map(() => 0)
  guids.forEach(guid => counts[selectVariant(variants, guid, experimentId).selected.id]++)
  return counts
}

// How far counts are from what is expected; chance alone stays below 20 in 999 of 1,000 cases here.
const distance = (counts, expected) =>
  counts.reduce((sum, count, index) => sum + (count - expected[index]) ** 2 / expected[index], 0)

describe('how visitors are split over the variants', () => {
  beforeEach(() => jest.spyOn(Math, 'random').mockImplementation(seededRandom(7)))
  afterEach(() => jest.restoreAllMocks())

  describe.each(Object.keys(visitors))('%s', kind => {
    test.each([
      ['two equal', [5, 5]],
      ['four equal', [25, 25, 25, 25]],
      ['four with the default weight', [5, 5, 5, 5]],
      ['uneven', [10, 60, 25, 5]],
    ])('%s: each variant gets its share', (_, weights) => {
      const guids = Array.from({ length: visitorCount }, visitors[kind])
      const total = weights.reduce((sum, weight) => sum + weight, 0)
      const expected = weights.map(weight => (visitorCount * weight) / total)
      experimentIds.forEach(experimentId => {
        const counts = countPicks(withWeights(weights), guids, experimentId)
        expect(distance(counts, expected)).toBeLessThan(20)
      })
    })

    test('the variant in one experiment says nothing about the variant in another', () => {
      const variants = withWeights([25, 25, 25, 25])
      const guids = Array.from({ length: visitorCount }, visitors[kind])
      const pick = (guid, experimentId) => selectVariant(variants, guid, experimentId).selected.id
      const pairs = Array(16).fill(0)
      guids.forEach(
        guid => pairs[pick(guid, experimentIds[0]) * 4 + pick(guid, experimentIds[1])]++
      )
      expect(distance(pairs, Array(16).fill(visitorCount / 16))).toBeLessThan(40)
    })
  })
})
