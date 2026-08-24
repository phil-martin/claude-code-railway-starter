import { expect, test } from '@playwright/test'

/** Example feature. `npm run eject-demo` deletes this file. */

test('a note can be added and removed', async ({ page }) => {
  await page.goto('/notes')
  await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible()

  const title = `Test note ${Date.now()}`
  await page.getByLabel('New note title').fill(title)
  await page.getByRole('button', { name: 'Add' }).click()
  await expect(page.getByText(title)).toBeVisible()

  await page.locator('li', { hasText: title }).getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText(title)).toBeHidden()
})
