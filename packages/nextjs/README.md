# @xaiku/nextjs

Test your copy in a Next.js app. Versions are fetched on the server, so the page arrives with the right one.

## Installation

```bash
npm install @xaiku/nextjs
```

It needs Next.js 16.

## Set up the App Router

**1. Add your public key**

```bash
# .env.local
NEXT_PUBLIC_XAIKU_API_KEY=pk_your_public_key
```

**2. Give each visitor a stable ID**

```js
// proxy.js
import { xaikuMiddleware } from '@xaiku/nextjs/server'

export const proxy = request => xaikuMiddleware(request)

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
```

The cookie is on the response `xaikuMiddleware` returns, so return that response. If you call it and ignore the result, the visitor gets no cookie. If you already have a proxy that returns its own response, copy the cookies onto it:

```js
import { NextResponse } from 'next/server'
import { xaikuMiddleware } from '@xaiku/nextjs/server'

export const proxy = async request => {
  const response = NextResponse.next() // your own response

  const { cookies } = await xaikuMiddleware(request)
  cookies.getAll().forEach(cookie => response.cookies.set(cookie))

  return response
}
```

This works for `NextResponse.next()`, `NextResponse.rewrite()` and `NextResponse.redirect()`. The cookies are all you need to copy: the page render of the same request reads them too, and request headers you override stay as you set them.

**3. Add the server provider**

```jsx
// app/layout.js
// No cacheComponents in your next.config? Leave Suspense out
import { Suspense } from 'react'
import { XaikuProvider } from '@xaiku/nextjs/server'

const RootLayout = ({ children }) => (
  <html lang="en">
    <body>
      <Suspense>
        <XaikuProvider>{children}</XaikuProvider>
      </Suspense>
    </body>
  </html>
)

export default RootLayout
```

Use `<Suspense>` only if your `next.config` turns on [`cacheComponents`](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents). Then the build fails without it, because the provider reads cookies. Without `cacheComponents`, leave it out: with it, a missing page or a redirect answers with status 200.

**4. Show the copy and mark the conversion**

A component that passes a function to `Text`, or uses a tracking hook, must be a client component.

```jsx
// app/hero.js
'use client'

import { Experiment, Text, useTrackConversion } from '@xaiku/nextjs'

const experimentId = 'your_experiment_id'

const Hero = () => {
  const trackSignup = useTrackConversion({ experimentId })

  return (
    <Experiment id={experimentId}>
      <Text id="headline" fallback="Your current headline">
        {text => <h1>{text}</h1>}
      </Text>
      <button onClick={trackSignup}>Sign up</button>
    </Experiment>
  )
}

export default Hero
```

Views are counted for you. Call the conversion where the visitor does what you want, such as after a successful signup.

## Pages Router

Wrap the app in the client provider and use the same components.

```jsx
// pages/_app.js
import { XaikuProvider } from '@xaiku/nextjs'

const App = ({ Component, pageProps }) => (
  <XaikuProvider pkey={process.env.NEXT_PUBLIC_XAIKU_API_KEY}>
    <Component {...pageProps} />
  </XaikuProvider>
)

export default App
```

## Exports

| From | Exports |
| --- | --- |
| `@xaiku/nextjs` | `XaikuProvider`, `XaikuContext`, `Experiment`, `useExperimentId`, `Text`, `useText`, `useTrackView`, `useTrackClick`, `useTrackConversion` |
| `@xaiku/nextjs/server` | `XaikuProvider`, `xaikuMiddleware`, and a server SDK factory as the default export |

## Page measures

The SDK also measures time on page, scroll depth and load time for each experiment. Pass `skipPageMeasures` to `XaikuProvider` to turn that off.

## More

[Quickstart](https://novykh.github.io/xaiku-sdk/docs/quickstarts/nextjs), [reference](https://novykh.github.io/xaiku-sdk/docs/sdk/nextjs) and [test mode](https://novykh.github.io/xaiku-sdk/docs/guides/test-mode).
