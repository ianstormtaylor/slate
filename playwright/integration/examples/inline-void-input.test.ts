import { test, expect } from '@playwright/test'

test.describe('input inside an inline void', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/examples/inline-void-input')
  })

  test('keeps typed characters after the input is clicked again', async ({
    page,
  }) => {
    const field = page.getByRole('textbox', { name: 'Field' })
    await page
      .locator('[data-slate-editor] [data-slate-string]')
      .first()
      .click()
    await field.click()
    await field.click()
    await page.keyboard.type('example')
    await expect(field).toHaveValue('example')
  })
})
