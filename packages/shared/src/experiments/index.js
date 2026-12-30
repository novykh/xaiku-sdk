import onNextTick from '~/onNextTick'
import { stores, storeNames, checkSizeForCookie, checkSizeForLocalStorage } from '~/storage'
import fetchExperiments from './fetchExperiments'
import getPartText from './getPartText'
import selectVariant from './selectVariant'

const toList = ids => (ids ? (Array.isArray(ids) ? ids : [ids]).map(String) : [])

const checkSize = (experiments, storeName) => {
  switch (storeName) {
    case storeNames.cookie:
      return [checkSizeForCookie(experiments), stores.localStorage]
    case storeNames.localStorage:
    case storeNames.sessionStorage:
      return [checkSizeForLocalStorage(experiments), stores.memory]
    case storeNames.memory:
      return [true]
    default:
      return [true, stores.memory]
  }
}

// Weights change while an experiment runs; a visitor stays on the variant they already saw.
const keepVariant = (variants, seenIds) => {
  const keptId = seenIds.find(id => id != null && variants.some(variant => variant.id === id))
  if (keptId == null) return null

  const selected = variants.find(variant => variant.id === keptId)

  return {
    selected,
    control: selected.control ? selected : variants.find(variant => variant.control),
  }
}

export default async sdk => {
  // Drafts are stored apart, so a real visit never shows one or credits it with a conversion
  const suffix = sdk.options.testMode ? 'test__' : ''
  const experimentsKey = `__xaiku__experiments__${suffix}`
  const variantsKey = `__xaiku__variants__${suffix}`
  const seenVariantsKey = `__xaiku__seen_variants__${suffix}`

  let localVariants = sdk.options.variants ?? null

  let storage = sdk.storage
  let fetching = 0
  let hasFetched = false
  let keep = {}

  sdk.isFetchingExperiments = () => fetching > 0

  // Tells "nothing is running" from "xaiku did not answer": both leave the page without variants
  sdk.hasFetchedExperiments = () => hasFetched

  // Another page can ask for other experiments, and must not make this visitor's variants forgotten
  const readSeenVariants = () => sdk.storage.get(seenVariantsKey) ?? {}

  sdk.getSeenVariant = experimentId => readSeenVariants()[experimentId] ?? null

  const rememberVariants = variants => {
    const seen = Object.entries(variants)
      .filter(([, variant]) => variant?.selected?.id != null)
      .map(([uid, { selected }]) => [uid, { id: selected.id, label: selected.label }])
    sdk.storage.set(seenVariantsKey, { ...readSeenVariants(), ...Object.fromEntries(seen) })
  }

  // What the page asked for and did not get has ended or is paused
  const forgetEnded = (ids, fetched) => {
    const isRunning = uid => fetched[uid] || (ids.length > 0 && !ids.includes(uid))
    const running = Object.entries(readSeenVariants()).filter(([uid]) => isRunning(uid))
    sdk.storage.set(seenVariantsKey, Object.fromEntries(running))
  }

  sdk.setExperiments = experiments => {
    onNextTick(() => {
      const [sizeIsOk, fallbackStore] = checkSize(experiments, storage.name)
      if (storage.name !== storeNames.memory && !sizeIsOk) {
        console.warn('Experiments size exceeds storage size validation')
        storage.delete(experimentsKey)
        storage = fallbackStore()
      }
      storage.set(experimentsKey, experiments)
    })
  }

  sdk.getExperiments = async (ids, { force } = {}) => {
    if (!force && sdk.options.experiments && Object.keys(sdk.options.experiments).length) {
      if (!storage.get(experimentsKey)) sdk.setExperiments(sdk.options.experiments)

      return sdk.options.experiments
    }

    ids = toList(ids)

    fetching++
    const fetched = await fetchExperiments(sdk, ids)
    fetching--
    if (fetched) {
      hasFetched = true
      forgetEnded(ids, fetched)
    }
    const experiments = fetched ?? storage.get(experimentsKey) ?? {}

    sdk.setExperiments(experiments)
    keep = fetched ? shownBesides(ids) : (localVariants ?? {})
    sdk.trigger('experiments:fetched', experiments)

    return experiments
  }

  sdk.getVariants = () => {
    if (localVariants) return localVariants

    const storageVariants = storage.get(variantsKey)

    if (storageVariants && Object.keys(storageVariants).length) return storageVariants

    return null
  }

  sdk.getSelectedVariantId = experimentId => localVariants?.[experimentId]?.selected?.id ?? null

  sdk.setVariants = variants => {
    localVariants = variants
    rememberVariants(variants)
    onNextTick(() => sdk.storage.set(variantsKey, variants))
  }

  sdk.selectVariants = (experiments, { force, keep = {} } = {}) => {
    if (!experiments) return null

    const previous = sdk.getVariants()

    if (!force && previous) return previous

    const variants = Object.keys(experiments).reduce((h, uid) => {
      // What the page was given can be newer than what this browser stored
      const seenIds = [
        sdk.getSelectedVariantId(uid),
        sdk.options.selectedVariantIds?.[uid],
        previous?.[uid]?.selected?.id,
        sdk.getSeenVariant(uid)?.id,
      ]
      h[uid] =
        keepVariant(experiments[uid], seenIds) ?? selectVariant(experiments[uid], sdk.guid, uid)
      return h
    }, {})

    sdk.setVariants({ ...keep, ...variants })

    Object.values(variants).forEach(variant => sdk.trigger('variants:select', variant))

    return variants
  }

  // Asking for some experiments says nothing about the others this page already shows
  const shownBesides = ids =>
    ids.length
      ? Object.fromEntries(
          Object.entries(localVariants ?? {}).filter(([uid]) => !ids.includes(uid))
        )
      : {}

  sdk.on('experiments:fetched', experiments =>
    sdk.selectVariants(experiments, { force: true, keep })
  )

  sdk.getVariant = (experimentId, { control = false } = {}) => {
    const variants = sdk.getVariants()

    if (!variants) {
      if (sdk.options.dev) console.warn('Variants not found', experimentId)
      return null
    }

    const variant = variants[experimentId]

    if (!variant) {
      if (sdk.options.dev) console.warn('Variant not found', experimentId)
      return null
    }

    return control ? variant.control : variant.selected
  }

  sdk.getVariantId = experimentId =>
    sdk.getVariant(experimentId)?.id ?? sdk.getSeenVariant(experimentId)?.id ?? null

  sdk.getVariantText = (experimentId, partId, { control = false } = {}) => {
    const variant = sdk.getVariant(experimentId, { control })

    const text = getPartText(variant, partId)

    if (variant && !text && sdk.options.dev)
      console.warn('Variant text not found', experimentId, partId)

    return text
  }

  // A server render already asked xaiku, so the browser does not hear about them from a fetch
  if (localVariants && sdk.options.skipExperiments) {
    forgetEnded(toList(sdk.experimentIds), localVariants)
    rememberVariants(localVariants)
  }

  if (!sdk.options.skipExperiments) await sdk.getExperiments(sdk.experimentIds)
}
