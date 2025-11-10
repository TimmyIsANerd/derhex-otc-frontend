import { test, expect } from '@playwright/test'

// Visual baseline for the home page
// Run with: pnpm e2e -- --update-snapshots to refresh snapshots

test('home page visual', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  const screenshot = await page.screenshot({ fullPage: true })
  expect(screenshot).toMatchSnapshot('home.png', { maxDiffPixels: 200 })
})
