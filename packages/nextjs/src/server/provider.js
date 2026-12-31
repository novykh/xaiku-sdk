'use server'

import React from 'react'
import { unstable_rethrow } from 'next/navigation.js'
import { XaikuProvider as ClientProvider } from '@xaiku/react'
import nextjsLib from 'next/package.json' with { type: 'json' }
import makeSdk from './makeSdk'

const Provider = async ({
  children,
  pkey = process.env.NEXT_PUBLIC_XAIKU_API_KEY,
  userId,
  sdk,
  requestTimeout,
  ...rest
}) => {
  try {
    sdk = sdk || (await makeSdk({ ...rest, requestTimeout, pkey, userId }))

    await sdk.getExperiments(rest.experimentIds ?? sdk.experimentIds)
  } catch (error) {
    // Next.js throws its own signals through here, such as "this page reads cookies"
    unstable_rethrow(error)
    console.error(error)
  }

  const experimentIds = rest.experimentIds ?? sdk?.experimentIds
  const variants = sdk?.getVariants()
  const hasVariants = !!variants && Object.keys(variants).length > 0
  const isAnswered = hasVariants || !!sdk?.hasFetchedExperiments?.()
  // The browser writes the cookie anew, so it needs the versions of experiments it did not ask for
  const needsSeenVariants = !hasVariants || !!experimentIds?.length

  // The browser reads its own flag, because the cookie may be a page load behind. It still has to
  // know that this page shows drafts, or it would count their views as real ones.
  const { testMode, testModeFromCookie } = sdk?.options ?? {}
  const passedTestMode = testModeFromCookie ? undefined : testMode

  // The browser gets the variants this visitor was given, never the ones they were not.
  // With them it has nothing to fetch; without them it fetches for itself. An empty set, when no
  // experiment is running, keeps it from showing the variants it stored on an earlier visit.
  return (
    <ClientProvider
      {...rest}
      framework="nextjs"
      frameworkVersion={nextjsLib?.version || 'N/A'}
      userId={userId}
      pkey={pkey}
      guid={sdk?.guid}
      experimentIds={experimentIds}
      variants={isAnswered ? variants : undefined}
      skipExperiments={hasVariants}
      selectedVariantIds={needsSeenVariants ? sdk?.options.selectedVariantIds : undefined}
      variantsCookie
      testMode={rest.testMode ?? passedTestMode}
      isRenderedInTestMode={isAnswered && !!testMode}
    >
      {children}
    </ClientProvider>
  )
}

export default Provider
