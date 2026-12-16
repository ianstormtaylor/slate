import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Transforms } from 'slate'
import { IS_FOCUSED } from 'slate-dom'
import { Editable, Slate, withReact } from '../src'
import { insertAtCaret } from '../src/utils/insert-at-caret'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

const setup = async (value = 'hello world', offset = 5) => {
  const editor = withReact(createEditor())
  const view = render(
    <Slate editor={editor} initialValue={[{ children: [{ text: value }] }]}>
      <Editable />
    </Slate>
  )
  const editable = view.container.querySelector(
    '[contenteditable="true"]'
  ) as HTMLElement
  const span = editable.querySelector('[data-slate-string]') as HTMLElement
  const text = span.firstChild as Text
  const selection = window.getSelection()!

  await act(async () => {
    editable.focus()
    IS_FOCUSED.set(editor, true)
    selection.collapse(text, offset)
    Transforms.select(editor, { path: [0, 0], offset })
  })

  return { editor, span, text, selection }
}

describe('insertAtCaret', () => {
  it.each([
    ['hello', '!', ' world'],
    ['hello 😀', '!', ''],
    ['a', '😀b', 'c'],
  ])(
    'keeps the caret after inserting %s + %s + %s',
    async (before, insert, after) => {
      const { editor, span, text, selection } = await setup(
        before + after,
        before.length
      )
      const next = before + insert + after

      expect(insertAtCaret(editor, span, next)).toBe(true)
      expect(span.firstChild).toBe(text)
      expect(text.data).toBe(next)
      expect(selection.isCollapsed).toBe(true)
      expect(selection.anchorNode).toBe(text)
      expect(selection.anchorOffset).toBe(before.length + insert.length)
    }
  )

  it('refuses changes that are not an insertion at the caret', async () => {
    const { editor, span } = await setup()

    expect(insertAtCaret(editor, span, 'HELLO WORLD')).toBe(false)
    expect(insertAtCaret(editor, span, 'hello worl')).toBe(false)
    expect(span.textContent).toBe('hello world')
  })

  it('refuses an expanded selection', async () => {
    const { editor, span, text, selection } = await setup()

    await act(async () => {
      selection.setBaseAndExtent(text, 2, text, 4)
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 4 },
      })
    })

    expect(insertAtCaret(editor, span, 'heXYlo world')).toBe(false)
    expect(span.textContent).toBe('hello world')
  })
})
