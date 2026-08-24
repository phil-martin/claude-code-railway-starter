import { expect, test } from '@playwright/test'

test('the app loads and the example feature works', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible()

  const title = `Test note ${Date.now()}`
  await page.getByLabel('New note title').fill(title)
  await page.getByRole('button', { name: 'Add' }).click()

  await expect(page.getByText(title)).toBeVisible()

  await page.locator('li', { hasText: title }).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText(title)).toBeHidden()
})

test('nothing about accounts is shown while they are turned off', async ({ page, request }) => {
  const me = await (await request.get('/api/me')).json()
  test.skip(me.authMode !== 'none', 'this run has accounts turned on')

  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Sign in' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Sign out' })).toHaveCount(0)
})
