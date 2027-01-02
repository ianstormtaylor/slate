import { test, expect, Page } from '@playwright/test'
import {
  blockTexts,
  cutWithShortcut,
  dragSelection,
  selectStrings,
} from '../support/move-text'
import { clearEditor, getEditorHandle } from '../support/editor'

const typeLines = async (page: Page, lines: string[]) => {
  const textbox = page.getByRole('textbox')
  await textbox.click()
  await textbox.selectText()
  await textbox.press('Backspace')
  for (const [index, line] of lines.entries()) {
    if (index > 0) {
      await textbox.press('Enter')
    }
    await textbox.pressSequentially(line)
  }
  await expect.poll(() => blockTexts(page)).toEqual(lines)
  await page.waitForTimeout(250)
}

test.describe('plaintext example', () => {
  test.beforeEach(async ({ page }) => await page.goto('/examples/plaintext'))

  test('inserts text when typed', async ({ page }) => {
    await page.getByRole('textbox').press('Home')
    await page.getByRole('textbox').pressSequentially('Hello World')
    expect(await page.getByRole('textbox').textContent()).toContain(
      'Hello World'
    )
  })

  test.describe('moving whole lines', () => {
    test('dragging a line keeps the line count', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'firefox', 'Native text drags need Firefox')
      await typeLines(page, ['one', 'two', 'three'])
      await selectStrings(
        page,
        { text: 'two', offset: 0 },
        { text: 'three', offset: 0 }
      )
      await dragSelection(page, 'two', { text: 'one', edge: 'end' })
      await expect.poll(() => blockTexts(page)).toEqual(['onetwo', '', 'three'])
    })

    test('dropping onto the dragged text changes nothing', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'firefox', 'Native text drags need Firefox')
      await typeLines(page, ['one', 'two', 'three'])
      await selectStrings(
        page,
        { text: 'two', offset: 0 },
        { text: 'three', offset: 0 }
      )
      await dragSelection(page, 'two', { text: 'two', edge: 'end' })
      await page.waitForTimeout(300)
      expect(await blockTexts(page)).toEqual(['one', 'two', 'three'])
    })

    test('cutting a line removes it and copies its line break', async ({
      page,
    }) => {
      await typeLines(page, ['one', 'two', 'three'])
      await selectStrings(
        page,
        { text: 'two', offset: 0 },
        { text: 'three', offset: 0 }
      )
      const fragment = await cutWithShortcut(page)
      expect(fragment).toEqual([
        { type: 'paragraph', children: [{ text: 'two' }] },
        { type: 'paragraph', children: [{ text: '' }] },
      ])
      await expect.poll(() => blockTexts(page)).toEqual(['one', 'three'])
    })
  })

  test('inserting while blurred keeps the selection where it was', async ({
    page,
  }) => {
    const textbox = page.getByRole('textbox')
    await textbox.click()
    const lineLength = await page.evaluate(() => {
      const text = document.querySelector('[data-slate-string]')!.firstChild!
      const length = text.textContent!.length
      window.getSelection()!.setBaseAndExtent(text, length, text, length)
      return length
    })
    await page.waitForTimeout(200)

    const insertWhileBlurred = (text: string) =>
      page.evaluate(text => {
        const element = document.querySelector('[data-slate-editor]')!
        const fiberKey = Object.keys(element).find(key =>
          key.startsWith('__reactFiber$')
        )!
        let fiber = (element as any)[fiberKey]
        while (fiber && !fiber.memoizedProps?.editor) {
          fiber = fiber.return
        }
        const editor = fiber.memoizedProps.editor
        let outside = document.querySelector<HTMLButtonElement>('#outside')
        if (!outside) {
          outside = document.createElement('button')
          outside.id = 'outside'
          outside.textContent = 'outside'
          document.body.appendChild(outside)
        }
        outside.focus()
        editor.insertText(text)
        return new Promise(resolve =>
          setTimeout(() => resolve(editor.selection?.anchor.offset), 300)
        )
      }, text)

    expect(await insertWhileBlurred('-')).toBe(lineLength + 1)
    expect(await insertWhileBlurred('+')).toBe(lineLength + 2)
    await expect(textbox).toContainText('<textarea>!-+')
  })

  test('a selection made just before blur reaches the editor', async ({
    page,
  }) => {
    const textbox = page.getByRole('textbox')
    await textbox.click()
    await page.waitForTimeout(200)

    const offset = await page.evaluate(async () => {
      const element = document.querySelector('[data-slate-editor]')!
      const fiberKey = Object.keys(element).find(key =>
        key.startsWith('__reactFiber$')
      )!
      let fiber = (element as any)[fiberKey]
      while (fiber && !fiber.memoizedProps?.editor) {
        fiber = fiber.return
      }
      const editor = fiber.memoizedProps.editor
      const text = document.querySelector('[data-slate-string]')!.firstChild!
      const wait = (ms: number) =>
        new Promise(resolve => setTimeout(resolve, ms))
      window.getSelection()!.setBaseAndExtent(text, 1, text, 1)
      await wait(20)
      window.getSelection()!.setBaseAndExtent(text, 5, text, 5)
      await wait(20)
      const outside = document.createElement('button')
      outside.textContent = 'outside'
      document.body.appendChild(outside)
      outside.focus()
      await wait(300)
      return editor.selection?.anchor.offset
    })

    expect(offset).toBe(5)
  })

  test('an arrow key starts from a caret moved just before it', async ({
    page,
  }) => {
    const textbox = page.getByRole('textbox')
    await textbox.click()
    await page.waitForTimeout(200)

    await page.evaluate(async () => {
      const text = document.querySelector('[data-slate-string]')!.firstChild!
      window.getSelection()!.setBaseAndExtent(text, 1, text, 1)
      await new Promise(resolve => setTimeout(resolve, 20))
      window.getSelection()!.setBaseAndExtent(text, 5, text, 5)
    })
    await page.keyboard.press('ArrowRight')

    const editor = await getEditorHandle(textbox)
    await expect
      .poll(() => editor.evaluate(editor => editor.selection?.anchor.offset))
      .toBe(6)
    await editor.dispose()
  })

  test.describe('deleting a line backward', () => {
    const deleteLine = async (page: Page, text: string) => {
      const textbox = page.getByRole('textbox')
      await clearEditor(textbox)
      const editor = await getEditorHandle(textbox)
      await editor.evaluate((editor, text) => editor.insertText(text), text)
      await expect(textbox.locator('[data-slate-string]')).toHaveCount(1)
      await editor.evaluate(editor => editor.deleteBackward('line'))
      const left = await editor.evaluate(editor => editor.string([]))
      await editor.dispose()
      return left
    }

    test('keeps the line break before it', async ({ page }) => {
      expect(await deleteLine(page, 'one\ntwo')).toBe('one\n')
    })

    test('keeps the lines above an empty last line', async ({ page }) => {
      expect(await deleteLine(page, '\none\ntwo\n')).toBe('\none\ntwo')
    })

    test('stops where a long line wraps', async ({ page }) => {
      const left = await deleteLine(page, `${'word '.repeat(60)}end`)
      expect(left).toMatch(/^(word )+$/)
    })
  })

  for (const type of ['copy', 'cut'] as const) {
    test(`${type} takes a selection made just before it`, async ({ page }) => {
      const textbox = page.getByRole('textbox')
      await textbox.click()
      await page.waitForTimeout(200)

      const result = await page.evaluate(async type => {
        const string = document.querySelector('[data-slate-string]')!
        const text = string.firstChild!
        const expected = text.textContent!.slice(0, 5)
        const wait = (ms: number) =>
          new Promise(resolve => setTimeout(resolve, ms))

        // Let one selection reach editor.selection, then select something
        // else and copy right away, before selectionchange is processed
        window.getSelection()!.setBaseAndExtent(text, 0, text, 1)
        await wait(300)
        window.getSelection()!.setBaseAndExtent(text, 0, text, 5)

        // Firefox gives the event its own clipboardData rather than the one
        // passed in, so read it back from the event
        const event = new ClipboardEvent(type, {
          clipboardData: new DataTransfer(),
          bubbles: true,
          cancelable: true,
        })
        string.dispatchEvent(event)

        return {
          expected,
          copied: event.clipboardData!.getData('text/plain'),
        }
      }, type)

      expect(result.copied).toBe(result.expected)
    })
  }
})
