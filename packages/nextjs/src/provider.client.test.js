/** @jest-environment jsdom */
import React, { useContext } from 'react'
import { render } from '@testing-library/react'
import nextPackage from 'next/package.json'
import { XaikuContext, XaikuProvider } from './index'

it('the browser provider reports Next.js as the framework', () => {
  let sdk
  const Probe = () => {
    sdk = useContext(XaikuContext)
    return null
  }

  render(
    <XaikuProvider pkey="pk_test_123" skipExperiments>
      <Probe />
    </XaikuProvider>
  )

  expect(sdk.client.getAttributes()).toMatchObject({
    framework: 'nextjs',
    frameworkVersion: nextPackage.version,
  })
})
