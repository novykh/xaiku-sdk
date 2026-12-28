import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

export const experimentId = '65abc0000000000000000001'

export const control = {
  id: '65abc0000000000000aaaaaa',
  label: 'Control',
  control: true,
  weight: 50,
  parts: { headline: 'Coffee, delivered', cta: 'Order now' },
}

export const challenger = {
  id: '65abc0000000000000bbbbbb',
  label: '#1',
  weight: 50,
  parts: { headline: 'Wake up to fresh coffee', cta: 'Get my first bag' },
}

const readBody = async request => {
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  return Buffer.concat(chunks).toString()
}

// Answers like the xaiku API, so the example runs without an account and counts nothing for real
export const startStandIn = ({ port, getVariants, onEvents, isDownFor = () => false }) => {
  const server = createServer(async (request, response) => {
    if (isDownFor(request)) return request.destroy()

    response.setHeader('Access-Control-Allow-Origin', request.headers.origin ?? '*')
    response.setHeader('Access-Control-Allow-Credentials', 'true')
    response.setHeader(
      'Access-Control-Allow-Headers',
      request.headers['access-control-request-headers'] ?? '*'
    )
    if (request.method === 'OPTIONS') return response.writeHead(204).end()

    response.setHeader('Content-Type', 'application/json')
    if (request.url.endsWith('/experiments')) {
      const variants = getVariants()
      // An experiment that is not running is left out
      const experiments = variants.length ? { [experimentId]: variants } : {}
      return response.end(JSON.stringify({ experiments }))
    }
    if (request.url.endsWith('/analytics')) {
      onEvents(JSON.parse(await readBody(request)).events)
      return response.end('{}')
    }
    response.writeHead(404).end('{}')
  })

  return new Promise(resolve => server.listen(port, () => resolve(server)))
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await startStandIn({
    port: 4100,
    getVariants: () => [control, challenger],
    onEvents: events =>
      events.forEach(({ eventName, variantId, partId, value }) =>
        console.log(eventName, { variantId, partId, value })
      ),
  })
  console.log('Stand-in for the xaiku API on http://localhost:4100')
}
