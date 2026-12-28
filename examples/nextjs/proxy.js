import { xaikuMiddleware } from '@xaiku/nextjs/server'

// Gives each visitor a stable id, so they keep the same version
export const proxy = request => xaikuMiddleware(request)

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
