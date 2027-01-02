import { cookies } from 'next/headers.js'
import { NextResponse } from 'next/server.js'
import { guidStorageKey } from '@xaiku/shared'
import makeSdk from './makeSdk'

const oneYearInSeconds = 365 * 24 * 60 * 60

export default async (request, options = {}) => {
  // Next refreshes the whole page after a server action when a cookie is set. The visitor got
  // theirs with the page.
  if (request?.headers.has('next-action')) return NextResponse.next()

  const cookieStore = await cookies()
  let guid = cookieStore.get(guidStorageKey)?.value

  try {
    const sdk = await makeSdk({
      pkey: process.env.NEXT_PUBLIC_XAIKU_API_KEY,
      guid,
      ...options,
    })
    guid = sdk.guid
  } catch (e) {
    console.error('Xaiku middleware error:', e)
  }

  const response = NextResponse.next()

  // Set on the response, the cookie reaches the browser and the render of this same request
  if (guid) response.cookies.set(guidStorageKey, guid, { path: '/', maxAge: oneYearInSeconds })

  return response
}
