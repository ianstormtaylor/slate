import { expect, test } from '@playwright/test'
import { getEditorHandle } from './support/editor'

test.describe('inserting characters at a collapsed selection', () => {
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Only desktop Chromium keeps the browser caret in the leaf text node'
  )

  test('advances the DOM caret without writing the selection back', async ({
    page,
  }) => {
    await page.goto('/examples/plaintext')

    const editable = page.getByRole('textbox', { name: 'Plain text editor' })
    await editable.click()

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

    const result = await editor.evaluate(async editor => {
      const selection = window.getSelection()!
      const caretNode = selection.anchorNode as Text
      const before = caretNode.data
      const setBaseAndExtent = Selection.prototype.setBaseAndExtent
      let writes = 0
      Selection.prototype.setBaseAndExtent = function (...args) {
        writes++
        setBaseAndExtent.apply(this, args)
      }

      try {
        editor.insertText('!')
        await new Promise<void>(resolve =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        )
        return {
          before,
          text: caretNode.data,
          kept: caretNode.isConnected && selection.anchorNode === caretNode,
          collapsed: selection.isCollapsed,
          offset: selection.anchorOffset,
          writes,
        }
      } finally {
        Selection.prototype.setBaseAndExtent = setBaseAndExtent
      }
    })

    expect(result).toMatchObject({
      text: `${result.before}!`,
      kept: true,
      collapsed: true,
      offset: result.before.length + 1,
      writes: 0,
    })
  })
})
