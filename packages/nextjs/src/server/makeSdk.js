import { cookies } from 'next/headers.js'
import makeSdk from '@xaiku/node'
import {
  guidStorageKey,
  readSelectedVariantIds,
  selectedVariantsCookieKey,
  testModeStorageKey,
} from '@xaiku/shared'
import nextjsLib from 'next/package.json' with { type: 'json' }

// The page waits for this. When it runs out, the browser asks xaiku itself.
const defaultRequestTimeout = 1000

export default async (options = {}) => {
  const cookieStore = await cookies()
  const testMode = cookieStore.get(testModeStorageKey)?.value === 'true'

  return makeSdk({
    ...options,
    pkey: options.pkey ?? process.env.NEXT_PUBLIC_XAIKU_API_KEY,
    framework: 'nextjs',
    frameworkVersion: nextjsLib?.version || 'N/A',
    skipClient: true,
    skipExperiments: true,
    guid: options.guid || cookieStore.get(guidStorageKey)?.value || options.userId,
    selectedVariantIds:
      options.selectedVariantIds ??
      readSelectedVariantIds(cookieStore.get(selectedVariantsCookieKey)?.value),
    requestTimeout: options.requestTimeout ?? defaultRequestTimeout,
    testMode: options.testMode ?? testMode,
    testModeFromCookie: options.testMode == null,
  })
}
