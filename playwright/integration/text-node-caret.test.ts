import { expect, test } from '@playwright/test'
import { getEditorHandle } from './support/editor'

test.describe('inserting characters at a collapsed selection', () => {
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Only desktop Chromium keeps the browser caret in the leaf text node'
  )

  test('keeps the DOM text node of the leaf', async ({ page }) => {
    await page.goto('/examples/plaintext')

    const editable = page.getByRole('textbox', { name: 'Plain text editor' })
    await editable.click()

    // The mobile project has no keyboard, so move the selection through the
    // editor instead of pressing End, then wait for Slate to write it to the
    // DOM before inserting.
    const editor = await getEditorHandle(editable)
    await editor.evaluate(editor => editor.select(editor.end([])))
    await expect
      .poll(() =>
        page.evaluate(() => {
          const string = document.querySelector('[data-slate-string]')
          const selection = window.getSelection()
          const node = selection?.anchorNode
          if (!string || !selection || !node) return false
          return (
            node.nodeType === Node.TEXT_NODE &&
            string.contains(node) &&
            selection.anchorOffset === (node as Text).data.length
          )
        })
      )
      .toBe(true)

    const before = await editable.evaluate(element => {
      const string = element.querySelector('[data-slate-string]')
      if (!string || !string.firstChild) throw new Error('Expected text node')
      ;(window as unknown as { caretNode: Node }).caretNode = string.firstChild
      return string.textContent
    })

    await editor.evaluate(editor => editor.insertText('!'))

    await expect
      .poll(() =>
        editable.evaluate(
          element =>
            element.querySelector('[data-slate-string]')?.textContent ?? ''
        )
      )
      .toBe(`${before}!`)

    const kept = await editable.evaluate(element => {
      const string = element.querySelector('[data-slate-string]')
      return (
        string?.firstChild ===
        (window as unknown as { caretNode: Node }).caretNode
      )
    })

    expect(kept).toBe(true)
  })
})
