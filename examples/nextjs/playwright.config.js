import { defineConfig } from '@playwright/test'
import { experimentId } from './standIn.js'

const port = 3100

export default defineConfig({
  testDir: './tests',
  // Every test talks to the same stand-in server
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL: `http://localhost:${port}`, channel: 'chrome' },
  webServer: {
    command: `next build && next start -p ${port}`,
    port,
    timeout: 120_000,
    env: {
      NEXT_PUBLIC_XAIKU_API_KEY: 'pk_stand_in',
      NEXT_PUBLIC_XAIKU_EXPERIMENT_ID: experimentId,
      NEXT_PUBLIC_XAIKU_API_URL: 'http://localhost:4100',
      NEXT_PUBLIC_POSTHOG_KEY: 'phc_stand_in',
      NEXT_PUBLIC_POSTHOG_HOST: 'https://posthog.test',
      NEXT_PUBLIC_GA_ID: 'G-STANDIN',
    },
  },
})
