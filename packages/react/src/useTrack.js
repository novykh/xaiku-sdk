import { useCallback, useEffect } from 'react'
import { useRunWithSdk, useSdk } from './provider'

const trackedViews = new Set()

export const useTrackView = ({ experimentId, variantId, partId }) => {
  const sdk = useSdk()

  useEffect(() => {
    if (!sdk || !experimentId) return

    const send = () => {
      const selected = variantId ?? sdk.getSelectedVariantId(experimentId)
      if (!selected) return false

      const trackingKey = `${experimentId}:${selected}:${partId ?? 'experiment'}`
      if (!trackedViews.has(trackingKey)) {
        trackedViews.add(trackingKey)
        sdk.track.events.trackView({ experimentId, variantId: selected, partId })
      }
      return true
    }

    if (send()) return

    const off = sdk.on('variants:select', () => {
      if (send()) off()
    })
    return off
  }, [sdk, experimentId, variantId, partId])
}

// The function given to runWithSdk must stay the same between renders: a repeated one waits once
const useTrackEvent = track => {
  const runWithSdk = useRunWithSdk()

  return useCallback(() => runWithSdk(track), [runWithSdk, track])
}

export const useTrackClick = ({ experimentId, variantId, partId }) => {
  const track = useCallback(
    sdk => {
      if (!experimentId) return

      sdk.track.events.trackClick({
        experimentId,
        variantId: variantId || sdk.getVariantId(experimentId),
        partId,
      })
    },
    [experimentId, variantId, partId]
  )

  return useTrackEvent(track)
}

export const useTrackConversion = ({ experimentId, variantId, partId, value }) => {
  const track = useCallback(
    sdk => {
      if (!experimentId) return

      sdk.track.events.trackConversion({
        experimentId,
        variantId: variantId || sdk.getVariantId(experimentId),
        partId,
        value,
      })
    },
    [experimentId, variantId, partId, value]
  )

  return useTrackEvent(track)
}
