'use server'

import React from 'react'
import { XaikuProvider as ClientProvider } from '@xaiku/react'
import makeSdk from './makeSdk'

const Provider = async ({
  children,
  pkey = process.env.NEXT_PUBLIC_XAIKU_API_KEY,
  userId,
  sdk,
  ...rest
}) => {
  try {
    sdk = sdk || (await makeSdk({ ...rest, pkey, userId }))

    await sdk.getExperiments()
  } catch (e) {
    console.log('CANNOT GET EXPERIMENTS', e)
  }

  const variants = sdk?.getVariants()
  const hasVariants = !!variants && Object.keys(variants).length > 0

  // The browser gets the variants this visitor was given, never the ones they were not.
  // With them it has nothing to fetch; without them it fetches for itself, and needs to know
  // which variants this visitor already saw.
  return (
    <ClientProvider
      {...rest}
      userId={userId}
      pkey={pkey}
      guid={sdk?.guid}
      variants={hasVariants ? variants : undefined}
      skipExperiments={hasVariants}
      selectedVariantIds={hasVariants ? undefined : sdk?.options.selectedVariantIds}
      variantsCookie
    >
      {children}
    </ClientProvider>
  )
}

export default Provider
