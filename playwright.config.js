import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/ui.spec.mjs',
  workers: 1,
  timeout: 25000,
  reporter: 'line',
  use: { browserName: 'chromium', channel: 'chrome', headless: true, baseURL: 'http://127.0.0.1:4175' },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
    reuseExistingServer: false,
    timeout: 20000,
    env: { VITE_SUPABASE_URL: 'https://sisaberapa-test.supabase.co', VITE_SUPABASE_ANON_KEY: 'test-only-public-key' },
  },
})
