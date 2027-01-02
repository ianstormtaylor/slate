import { test, expect } from '@playwright/test'
import { getEditorHandle } from '../support/editor'

test('commits a composition at the caret after a remote edit in the same text', async ({
  page,
  browserName,
}, info) => {
  test.skip(
    browserName !== 'chromium' || info.project.name === 'mobile',
    'Drives the IME through the Chromium DevTools protocol'
  )
  await page.goto('/examples/plaintext')
  const element = page.getByRole('textbox')
  await element.click()

  const editor = await getEditorHandle(element)
  await editor.evaluate(editor => {
    editor.select({ path: [0, 0], offset: 4 })
  })

  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.imeSetComposition', {
    text: 'ni',
    selectionStart: 2,
    selectionEnd: 2,
  })
  await editor.evaluate(editor => {
    editor.insertText('R', { at: { path: [0, 0], offset: 1 } })
  })
  await expect(element).toHaveText(
    'TRhis is editable plain text, just like a <textarea>!'
  )
  await cdp.send('Input.insertText', { text: '你' })

  await expect(element).toHaveText(
    'TRhis你 is editable plain text, just like a <textarea>!'
  )
  await editor.dispose()
})
