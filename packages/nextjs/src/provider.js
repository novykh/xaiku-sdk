'use client'

import React from 'react'
import { XaikuProvider } from '@xaiku/react'
import nextjsLib from 'next/package.json' with { type: 'json' }

const Provider = props => (
  <XaikuProvider {...props} framework="nextjs" frameworkVersion={nextjsLib?.version || 'N/A'} />
)

export default Provider
