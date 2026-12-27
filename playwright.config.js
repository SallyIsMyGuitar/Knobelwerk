'use strict';
/* Playwright-Testsuite. Nur für die Entwicklung, die App selbst braucht nichts davon. Anleitung: tests/README.md */
const { defineConfig, devices } = require('@playwright/test');
const PORT = Number(process.env.PORT) || 8431;
/** Firefox, WebKit und die Geräteprofile laufen mit denselben Tests. Was ein Browser nicht kann, überspringt der Test mit Begründung. */
module.exports = defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0, // Wackelige Tests sollen auffallen und nicht durch Wiederholen verschwinden.
  workers: process.env.CI ? 4 : undefined,
  timeout: 60_000,
  expect: { timeout: 7_000 },
  reporter: process.env.CI ? [['list'], ['github'], ['json', { outputFile: 'test-results/ergebnis.json' }]] : [['list'], ['json', { outputFile: 'test-results/ergebnis.json' }]],
  use: { baseURL: `http://127.0.0.1:${PORT}/`, locale: 'de-DE', timezoneId: 'Europe/Berlin', trace: 'retain-on-failure', acceptDownloads: true, actionTimeout: 10_000 },
  webServer: { command: 'node tests/server.js', env: { PORT: String(PORT) }, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], launchOptions: { firefoxUserPrefs: { 'media.navigator.streams.fake': true, 'media.navigator.permission.disabled': true, 'media.autoplay.default': 0 } } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'ipad', use: { ...devices['iPad (gen 7)'] } },
    { name: 'iphone', use: { ...devices['iPhone 13'] } },
  ],
});
