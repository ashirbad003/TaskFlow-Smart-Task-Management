import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  reporter: 'list',
  outputDir: 'node_modules/.cache/taskflow-playwright-results',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4173',
    cwd: import.meta.dirname,
    reuseExistingServer: false,
    env: { VITE_TASKS_API_URL: 'http://127.0.0.1:5000/api/tasks' },
    timeout: 30_000,
  },
})
