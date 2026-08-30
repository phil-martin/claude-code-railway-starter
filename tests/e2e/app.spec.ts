import { expect, test } from '@playwright/test'

/** Foundation behaviour: survives `npm run eject-demo`. */

test('the app loads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /up and running/i })).toBeVisible()
})

test('nothing about accounts is shown while they are turned off', async ({ page, request }) => {
  const me = (await (await request.get('/api/me')).json()) as { authMode: string }
  test.skip(me.authMode !== 'none', 'this run has accounts turned on')

  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
})

test('an unknown address says so instead of breaking', async ({ page }) => {
  await page.goto('/no-such-page')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})
