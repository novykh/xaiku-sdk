'use client'

import { useEffect } from 'react'
import { useTrackConversion } from '@xaiku/nextjs'

const experimentId = process.env.NEXT_PUBLIC_XAIKU_EXPERIMENT_ID

// Reloading the page or opening it again must not count the same order twice
const isCounted = orderId => {
  const key = `xaiku-counted-${experimentId}-${orderId}`
  try {
    if (localStorage.getItem(key)) return true
    localStorage.setItem(key, 'true')
  } catch {
    // The browser blocks storage: count the sale anyway
  }
  return false
}

const Sale = ({ orderId, total }) => {
  const trackSale = useTrackConversion({ experimentId, value: total })

  useEffect(() => {
    if (!isCounted(orderId)) trackSale()
  }, [orderId, trackSale])

  return null
}

export default Sale
