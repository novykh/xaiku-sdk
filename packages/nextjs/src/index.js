'use client'

import makeSdk from '@xaiku/react'
import nextjsLib from 'next/package.json' with { type: 'json' }

export { default as XaikuProvider } from './provider'
export {
  XaikuContext,
  Text,
  useText,
  useTrackView,
  useTrackClick,
  useTrackConversion,
  Experiment,
  useExperimentId,
} from '@xaiku/react'

/** @param {import('@xaiku/react').Options} [options] */
export default (options = {}) =>
  makeSdk({
    ...options,
    framework: 'nextjs',
    frameworkVersion: nextjsLib?.version || 'N/A',
  })
