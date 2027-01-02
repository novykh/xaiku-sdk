'use client'

import {
  isValidElement,
  cloneElement,
  createElement,
  useCallback,
  useEffect,
  useState,
} from 'react'
import { getPartText } from '@xaiku/shared'
import { useSdk, useVariants } from './provider'
import { useExperimentId } from './experiment'
import { useTrackView } from './useTrack'

const useForceUpdate = () => {
  const [, set] = useState(0)
  return useCallback(() => set(i => i + 1), [])
}

// The SDK is created after the first render. Until then the text comes from the variants
// the provider was given, so a server render and the hydration that follows show the variant.
const getGivenText = (variants, experimentId, id, control) =>
  getPartText(variants?.[experimentId]?.[control ? 'control' : 'selected'], id)

export const useText = (experimentId, id, fallback, control) => {
  const rerender = useForceUpdate()
  const sdk = useSdk()
  const variants = useVariants()

  useEffect(() => {
    if (!sdk) return

    // With no experiment left to show, only the answer comes: no variant is selected
    const offs = ['variants:select', 'experiments:fetched'].map(event => sdk.on(event, rerender))
    return () => offs.forEach(off => off())
  }, [sdk])

  if (!sdk) return getGivenText(variants, experimentId, id, control) ?? fallback

  return sdk.getVariantText(experimentId, id, { control }) ?? fallback
}

export const Text = ({ id, experimentId, children, fallback, control }) => {
  const contextExperimentId = useExperimentId()
  experimentId = experimentId ?? contextExperimentId

  useTrackView({ experimentId })
  useTrackView({ experimentId, partId: id })

  const resolvedFallback =
    fallback ??
    (isValidElement(children)
      ? children.props.children
      : typeof children === 'function'
        ? ''
        : (children ?? ''))

  const text = useText(experimentId, id, resolvedFallback, control)

  if (!experimentId) {
    console.warn('No experimentId provided, falling back to fallback prop.')
    return fallback
  }

  if (typeof children === 'function') return children(text)

  if (isValidElement(children))
    return cloneElement(
      children,
      { 'data-xaiku-experimentid': experimentId, 'data-xaiku-partid': id },
      text
    )

  return createElement(
    'span',
    { 'data-xaiku-experimentid': experimentId, 'data-xaiku-partid': id },
    text
  )
}
