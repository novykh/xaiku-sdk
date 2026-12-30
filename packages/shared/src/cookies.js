import getCookieDomain from './cookieDomain'

export const expiresInDays = days => {
  const date = new Date()
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000)
  return date.toUTCString()
}

export const buildCookie = (name, value, { crossSubdomain, expires, secure, sameSite }) => {
  const domain = crossSubdomain && getCookieDomain()

  return [
    `${name}=${value}`,
    'path=/',
    domain && `domain=.${domain}`,
    expires && `expires=${expires}`,
    secure && 'secure',
    sameSite && `SameSite=${sameSite}`,
  ]
    .filter(Boolean)
    .join('; ')
}

// For the cookies a server render reads
export const buildSharedCookie = (name, value, expires) =>
  buildCookie(name, value, {
    crossSubdomain: true,
    expires,
    // A page on http, such as localhost, cannot store a secure cookie
    secure: window.location.protocol === 'https:',
    sameSite: 'Lax',
  })

// Touching document.cookie throws in a sandboxed iframe
export const writeCookie = build => {
  try {
    document.cookie = build()
  } catch {
    // The page works without the cookie
  }
}
