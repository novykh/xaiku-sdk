import { GoogleAnalytics } from '@next/third-parties/google'
import { XaikuProvider } from '@xaiku/nextjs/server'
import './globals.css'

const gaId = process.env.NEXT_PUBLIC_GA_ID
const integrations = { posthog: !!process.env.NEXT_PUBLIC_POSTHOG_KEY, ga4: !!gaId }

export const metadata = { title: 'Xaiku Next.js example' }

const RootLayout = ({ children }) => (
  <html lang="en">
    <body>
      <XaikuProvider
        integrations={integrations}
        proxyApiUrl={process.env.NEXT_PUBLIC_XAIKU_API_URL}
      >
        {children}
      </XaikuProvider>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </body>
  </html>
)

export default RootLayout
