import os from 'os'
import process from 'process'

export default sdk => {
  let client = sdk.client
  let parentDestroy = client.destroy

  const serverContext = () => ({
    hostname: os.hostname(),
    platform: os.platform(),
    arch: os.arch(),
    cpuCount: os.cpus().length,
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),
    uptime: os.uptime(),
  })

  client.setAttributes({
    userAgent: 'Node.js Server',
    environment: process.env.NODE_ENV || 'development',
    cpuUsage: os.cpus(),
    memoryUsage: process.memoryUsage(),
    serverUptime: process.uptime(),
    serverContext: serverContext(),
  })

  client.destroy = () => {
    if (!client) return
    parentDestroy()
    client = null
    parentDestroy = null
  }

  return client
}
