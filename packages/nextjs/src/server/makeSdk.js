import { cookies } from 'next/headers.js'
import makeSdk from '@xaiku/node'
import { guidStorageKey, readSelectedVariantIds, selectedVariantsCookieKey } from '@xaiku/shared'
import nextjsLib from 'next/package.json' with { type: 'json' }

export default async (options = {}) => {
  const cookieStore = await cookies()
  const testMode = cookieStore.get('xaiku_test')?.value === 'true'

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
    testMode: options.testMode ?? testMode,
  })
}
