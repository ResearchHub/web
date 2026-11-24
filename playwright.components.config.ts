import { defineConfig, devices } from '@playwright/test';

/**
 * Component tests: each spec renders components to HTML with
 * `react-dom/server` and checks the result in a headless browser, with no
 * server or API behind it. They sit beside the components as `*.ct.spec.ts`.
 */
export default defineConfig({
  testDir: './components',
  testMatch: '**/*.ct.spec.ts',
  reporter: 'list',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
