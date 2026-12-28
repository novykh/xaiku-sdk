'use client'

import { useEffect } from 'react'
import { useTrackConversion } from '@xaiku/nextjs'

const experimentId = process.env.NEXT_PUBLIC_XAIKU_EXPERIMENT_ID

// Counts a sale each time the page is opened, for the version this visitor saw
const Sale = ({ total }) => {
  const trackSale = useTrackConversion({ experimentId, value: total })

  useEffect(() => {
    trackSale()
  }, [trackSale])

  return null
}

export default Sale
