const probe = '_xaiku_domain_'

const domainByHostname = {}

const accepts = domain => {
  const cookie = `${probe}=1; path=/; domain=.${domain}`
  document.cookie = cookie
  const accepted = document.cookie.includes(`${probe}=1`)
  document.cookie = `${cookie}; expires=Thu, 01 Jan 1970 00:00:00 GMT`
  return accepted
}

// Browsers refuse cookies for a public suffix such as co.uk, and no list of those ships with the
// SDK. So this asks the browser, from the shortest domain up. Null means the host itself.
export default () => {
  const { hostname } = window.location

  if (!(hostname in domainByHostname)) {
    const labels = hostname.split('.')
    const domains = labels.slice(0, -1).map((_, index) => labels.slice(index).join('.'))
    domainByHostname[hostname] = domains.reverse().find(accepts) ?? null
  }

  return domainByHostname[hostname]
}
