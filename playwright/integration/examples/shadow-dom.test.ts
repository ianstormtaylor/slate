import { test, expect } from '@playwright/test'
import { clearEditor, getEditorHandle } from '../support/editor'

test.describe('shadow-dom example', () => {
  test.beforeEach(async ({ page }) => await page.goto('/examples/shadow-dom'))

  test('renders slate editor inside nested shadow', async ({ page }) => {
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')

    await expect(innerShadow.getByRole('textbox')).toHaveCount(1)
  })

  test('renders slate editor inside nested shadow and edits content', async ({
    page,
  }) => {
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')

    await expect(textbox).toHaveCount(1)
    await clearEditor(textbox)
    await page.keyboard.type('Hello, Playwright!')
    await expect(textbox).toHaveText('Hello, Playwright!')
  })

  test('user can type add a new line in editor inside shadow DOM', async ({
    page,
  }) => {
    const consoleErrors: string[] = []
    page.on('console', msg => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text())
      }
    })

    const pageErrors: Error[] = []
    page.on('pageerror', error => {
      pageErrors.push(error)
    })

    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')

    await textbox.click()
    await page.keyboard.press('Enter')
    await page.keyboard.type('New line text')

    expect(consoleErrors, 'Console errors occurred').toEqual([])
    expect(pageErrors, 'Page errors occurred').toEqual([])

    await expect(textbox).toContainText('New line text')
  })

  test('replaces a Shift+Arrow selection made right after typing', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Desktop hardware keyboard selection')
    const textbox = page
      .locator('[data-cy="outer-shadow-root"]')
      .locator('> div')
      .getByRole('textbox')
    const text = 'This Editor is rendered within a nested Shadow DOM.'

    await textbox.click()
    await page.keyboard.press('End')
    const editor = await getEditorHandle(textbox)
    await expect
      .poll(() => editor.evaluate(editor => editor.selection?.focus.offset))
      .toBe(text.length)

    for (const [typed, replacement] of [
      [' abc', 'Y'],
      [' def', 'Q'],
      [' ghi', 'R'],
    ]) {
      await page.keyboard.type(typed)
      await page.keyboard.press('Shift+ArrowLeft')
      await page.keyboard.press('Shift+ArrowLeft')
      await page.keyboard.press('Shift+ArrowLeft')
      await page.keyboard.type(replacement)
    }

    await expect(textbox).toHaveText(`${text} Y Q R`)
  })
})
