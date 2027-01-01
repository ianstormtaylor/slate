import { test, expect, Locator } from '@playwright/test'
import { clearEditor, getEditorHandle } from '../support/editor'

const replayWebKitComposition = (
  editable: Locator,
  { composing, commit }: { composing: string[]; commit?: string }
) =>
  editable.evaluate(
    async (editable, { composing, commit }) => {
      const root = editable.getRootNode()

      if (!(root instanceof ShadowRoot)) {
        throw new Error('The editor must be inside a shadow root')
      }

      const selection = document.getSelection()!
      const caretInShadowRoot = () =>
        selection.getComposedRanges({ shadowRoots: [root] })[0] ?? null
      const start = caretInShadowRoot()

      if (!start?.collapsed || !(start.startContainer instanceof Text)) {
        throw new Error('The selection must be collapsed in a text node')
      }

      const textNode = start.startContainer
      const offset = start.startOffset
      let compositionText = ''
      const compositionIsIntact = () => {
        const end = caretInShadowRoot()
        const endOffset = offset + compositionText.length
        return (
          textNode.isConnected &&
          textNode.data.slice(offset, endOffset) === compositionText &&
          end?.collapsed &&
          end.startContainer === textNode &&
          end.startOffset === endOffset
        )
      }
      const waitPastSelectionChangeThrottle = () =>
        new Promise(resolve => setTimeout(resolve, 200))
      const fire = (event: Event) => editable.dispatchEvent(event)
      const compositionEvent = (type: string, data: string) =>
        new CompositionEvent(type, { bubbles: true, composed: true, data })
      const inputEvent = (
        type: 'beforeinput' | 'input',
        inputType: string,
        data: string | null,
        cancelable = false
      ) =>
        new InputEvent(type, {
          bubbles: true,
          composed: true,
          cancelable,
          inputType,
          data,
          isComposing: true,
        })

      fire(compositionEvent('compositionstart', ''))

      for (const text of composing) {
        fire(compositionEvent('compositionupdate', text))
        fire(inputEvent('beforeinput', 'insertCompositionText', text))
        textNode.replaceData(offset, compositionText.length, text)
        compositionText = text
        selection.collapse(textNode, offset + text.length)
        fire(inputEvent('input', 'insertCompositionText', text))
        await waitPastSelectionChangeThrottle()

        if (!compositionIsIntact()) {
          fire(compositionEvent('compositionend', ''))
          return { cancelled: true }
        }
      }

      if (commit === undefined) {
        return { cancelled: false }
      }

      fire(inputEvent('beforeinput', 'deleteCompositionText', null))
      textNode.deleteData(offset, compositionText.length)
      selection.collapse(textNode, offset)
      fire(inputEvent('input', 'deleteCompositionText', null))

      const insert = inputEvent(
        'beforeinput',
        'insertFromComposition',
        commit,
        true
      )
      fire(insert)

      if (!insert.defaultPrevented) {
        textNode.insertData(offset, commit)
        selection.collapse(textNode, offset + commit.length)
        fire(inputEvent('input', 'insertFromComposition', commit))
      }

      fire(compositionEvent('compositionend', commit))
      return { cancelled: false }
    },
    { composing, commit }
  )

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

  const compositions = [
    {
      name: 'a dead-key accent',
      before: 'C',
      composing: ['´'],
      commit: 'ó',
      after: 'mo',
    },
    {
      name: 'a Japanese conversion',
      before: 'A',
      composing: ['ｋ', 'か', 'かｎ', 'かんｊ', 'かんじ', '漢字'],
      commit: '漢字',
      after: 'b',
    },
  ]

  const pendingDeadKeyAccent = { composing: ['´'] }

  for (const { name, before, composing, commit, after } of compositions) {
    test(`keeps ${name} and the letters after it in WebKit`, async ({
      page,
      browserName,
    }) => {
      test.skip(browserName !== 'webkit', 'Replays WebKit composition events')
      const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
      const innerShadow = outerShadow.locator('> div')
      const textbox = innerShadow.getByRole('textbox')
      const editor = await getEditorHandle(textbox)
      const text = before + commit + after

      await clearEditor(textbox)
      await page.keyboard.type(before)
      await expect(textbox).toHaveText(before)

      expect(
        await replayWebKitComposition(textbox, { composing, commit })
      ).toEqual({
        cancelled: false,
      })
      await page.keyboard.type(after)

      await expect(textbox).toHaveText(text)
      expect(await editor.evaluate(editor => editor.string([]))).toBe(text)
      expect(await editor.evaluate(editor => editor.selection)).toEqual({
        anchor: { path: [0, 0], offset: text.length },
        focus: { path: [0, 0], offset: text.length },
      })
    })
  }

  test('types where you click mid-composition in WebKit', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'webkit', 'Replays WebKit composition events')
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const editor = await getEditorHandle(textbox)

    await clearEditor(textbox)
    await page.keyboard.type('Hello')
    await expect(textbox).toHaveText('Hello')

    expect(
      await replayWebKitComposition(textbox, pendingDeadKeyAccent)
    ).toEqual({ cancelled: false })

    const text = textbox.locator('[data-slate-string]')
    const box = (await text.boundingBox())!
    await page.mouse.click(box.x + 1, box.y + box.height / 2)
    await page.keyboard.type('Oh ')

    await expect(textbox).toHaveText('Oh Hello')
    expect(await editor.evaluate(editor => editor.string([]))).toBe('Oh Hello')
  })

  test('types where you click after blurring mid-composition in WebKit', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'webkit', 'Replays WebKit composition events')
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const editor = await getEditorHandle(textbox)

    await clearEditor(textbox)
    await page.keyboard.type('Hello')
    await expect(textbox).toHaveText('Hello')

    expect(
      await replayWebKitComposition(textbox, pendingDeadKeyAccent)
    ).toEqual({ cancelled: false })

    const link = page.getByRole('link', { name: 'GitHub' })
    await link.focus()
    await expect(link).toBeFocused()

    const text = textbox.locator('[data-slate-string]')
    const box = (await text.boundingBox())!
    await page.mouse.click(box.x + 1, box.y + box.height / 2)
    await page.keyboard.type('Oh ')

    await expect(textbox).toHaveText('Oh Hello')
    expect(await editor.evaluate(editor => editor.string([]))).toBe('Oh Hello')
  })

  test('places caret on click, selects forward and backward with Shift+Arrow, and types', async ({
    page,
  }) => {
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const slateString = textbox.locator('[data-slate-string]')

    await expect(slateString).toHaveText(
      'This Editor is rendered within a nested Shadow DOM.'
    )

    const targetOffset = 'This '.length
    const point = await slateString.evaluate((el, offset) => {
      const textNode = el.firstChild as Text
      const range = document.createRange()
      range.setStart(textNode, offset)
      range.setEnd(textNode, offset)
      const rect = range.getBoundingClientRect()
      return { x: rect.left, y: rect.top + rect.height / 2 }
    }, targetOffset)

    await page.mouse.click(point.x, point.y)

    const editor = await getEditorHandle(textbox)
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: targetOffset },
        focus: { path: [0, 0], offset: targetOffset },
      })

    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Shift+ArrowRight')
    }
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: targetOffset },
        focus: { path: [0, 0], offset: targetOffset + 6 },
      })

    await page.keyboard.press('ArrowRight')
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: targetOffset + 6 },
        focus: { path: [0, 0], offset: targetOffset + 6 },
      })
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Shift+ArrowLeft')
    }
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: targetOffset + 6 },
        focus: { path: [0, 0], offset: targetOffset },
      })

    await page.keyboard.type('Slate')
    await expect(slateString).toHaveText(
      'This Slate is rendered within a nested Shadow DOM.'
    )
    await editor.dispose()
  })

  test('restores caret inside nested shadow DOM on focus after blur', async ({
    page,
  }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', error => pageErrors.push(error))

    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const slateString = textbox.locator('[data-slate-string]')

    await expect(slateString).toHaveText(
      'This Editor is rendered within a nested Shadow DOM.'
    )

    const editor = await getEditorHandle(textbox)
    const offset = 'This '.length
    await editor.evaluate((editor, offset) => {
      editor.select({
        anchor: { path: [0, 0], offset },
        focus: { path: [0, 0], offset },
      })
    }, offset)

    await textbox.evaluate(el => (el as HTMLElement).blur())
    await expect
      .poll(() =>
        textbox.evaluate(
          el => (el.getRootNode() as ShadowRoot).activeElement === el
        )
      )
      .toBe(false)

    await textbox.evaluate(el => {
      const dataTransfer = new DataTransfer()
      dataTransfer.setData('text/plain', '')
      el.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          composed: true,
          cancelable: true,
          clientX: 0,
          clientY: 0,
          dataTransfer,
        })
      )
    })

    await expect
      .poll(() =>
        textbox.evaluate(
          el => (el.getRootNode() as ShadowRoot).activeElement === el
        )
      )
      .toBe(true)

    await page.keyboard.type('Focused ')
    await expect(slateString).toHaveText(
      'This Focused Editor is rendered within a nested Shadow DOM.'
    )
    expect(pageErrors).toEqual([])
    await editor.dispose()
  })

  test('restores a forward expanded selection inside nested shadow DOM on focus after blur', async ({
    page,
  }) => {
    const pageErrors: Error[] = []
    page.on('pageerror', error => pageErrors.push(error))

    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const slateString = textbox.locator('[data-slate-string]')

    await expect(slateString).toHaveText(
      'This Editor is rendered within a nested Shadow DOM.'
    )

    const editor = await getEditorHandle(textbox)
    const anchorOffset = 'This '.length
    const focusOffset = 'This Editor'.length
    await editor.evaluate(
      (editor, { anchorOffset, focusOffset }) => {
        editor.select({
          anchor: { path: [0, 0], offset: anchorOffset },
          focus: { path: [0, 0], offset: focusOffset },
        })
      },
      { anchorOffset, focusOffset }
    )

    await textbox.evaluate(el => (el as HTMLElement).blur())
    await expect
      .poll(() =>
        textbox.evaluate(
          el => (el.getRootNode() as ShadowRoot).activeElement === el
        )
      )
      .toBe(false)

    await textbox.evaluate(el => {
      const dataTransfer = new DataTransfer()
      dataTransfer.setData('text/plain', '')
      el.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          composed: true,
          cancelable: true,
          clientX: 0,
          clientY: 0,
          dataTransfer,
        })
      )
    })

    await expect
      .poll(() =>
        textbox.evaluate(
          el => (el.getRootNode() as ShadowRoot).activeElement === el
        )
      )
      .toBe(true)
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: anchorOffset },
        focus: { path: [0, 0], offset: focusOffset },
      })

    await page.keyboard.press('Shift+ArrowLeft')
    await expect
      .poll(() => editor.evaluate(editor => editor.selection))
      .toEqual({
        anchor: { path: [0, 0], offset: anchorOffset },
        focus: { path: [0, 0], offset: focusOffset - 1 },
      })
    await page.keyboard.type('Slate')
    await expect(slateString).toHaveText(
      'This Slater is rendered within a nested Shadow DOM.'
    )
    expect(pageErrors).toEqual([])
    await editor.dispose()
  })

  test('inserts composed CJK text at caret inside nested shadow DOM', async ({
    page,
  }) => {
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const slateString = textbox.locator('[data-slate-string]')

    await expect(slateString).toHaveText(
      'This Editor is rendered within a nested Shadow DOM.'
    )

    const targetOffset = 'This '.length
    const point = await slateString.evaluate((el, offset) => {
      const textNode = el.firstChild as Text
      const range = document.createRange()
      range.setStart(textNode, offset)
      range.setEnd(textNode, offset)
      const rect = range.getBoundingClientRect()
      return { x: rect.left, y: rect.top + rect.height / 2 }
    }, targetOffset)

    await page.mouse.click(point.x, point.y)
    await page.keyboard.insertText('中文')

    await expect(slateString).toHaveText(
      'This 中文Editor is rendered within a nested Shadow DOM.'
    )
  })

  test('drops text at the targeted offset inside nested shadow DOM', async ({
    page,
  }) => {
    const outerShadow = page.locator('[data-cy="outer-shadow-root"]')
    const innerShadow = outerShadow.locator('> div')
    const textbox = innerShadow.getByRole('textbox')
    const slateString = textbox.locator('[data-slate-string]')

    await expect(slateString).toHaveText(
      'This Editor is rendered within a nested Shadow DOM.'
    )

    const editor = await getEditorHandle(textbox)
    await editor.evaluate(editor => {
      editor.select({ anchor: editor.start([]), focus: editor.start([]) })
    })

    const dropOffset = 'This Editor'.length
    await slateString.evaluate((el, offset) => {
      const textNode = el.firstChild as Text
      const range = document.createRange()
      range.setStart(textNode, offset)
      range.setEnd(textNode, offset)
      const rect = range.getBoundingClientRect()
      const clientX = rect.left
      const clientY = rect.top + rect.height / 2

      const dataTransfer = new DataTransfer()
      dataTransfer.setData('text/plain', ' [dropped]')

      el.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          composed: true,
          cancelable: true,
          clientX,
          clientY,
          dataTransfer,
        })
      )
      el.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          composed: true,
          cancelable: true,
          clientX,
          clientY,
          dataTransfer,
        })
      )
    }, dropOffset)

    await expect(slateString).toHaveText(
      'This Editor [dropped] is rendered within a nested Shadow DOM.'
    )
    const selection = await editor.evaluate(editor => editor.selection)
    expect(selection).toEqual({
      anchor: { path: [0, 0], offset: dropOffset + ' [dropped]'.length },
      focus: { path: [0, 0], offset: dropOffset + ' [dropped]'.length },
    })
    await editor.dispose()
  })
})
