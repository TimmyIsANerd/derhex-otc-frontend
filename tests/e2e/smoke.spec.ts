import { test, expect } from '@playwright/test'

// Basic smoke test to ensure the app renders
// Uses PLAYWRIGHT_BASE_URL if provided; otherwise relies on dev server from webServer config

test('home page renders', async ({ page }) => {
  await page.goto('/')
  // Ensure body has some content
  const contentLength = await page.evaluate(() => document.body.innerText.length)
  expect(contentLength).toBeGreaterThan(0)
})
