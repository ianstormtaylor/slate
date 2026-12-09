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

const setup = async () => {
  const editor = withReact(createEditor())
  const view = render(
    <Slate
      editor={editor}
      initialValue={[{ children: [{ text: 'hello world' }] }]}
    >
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
    selection.collapse(text, 5)
    Transforms.select(editor, { path: [0, 0], offset: 5 })
  })

  return { editor, span, text, selection }
}

describe('insertAtCaret', () => {
  it('keeps the text node and advances its text', async () => {
    const { editor, span, text } = await setup()

    await act(async () => {
      expect(insertAtCaret(editor, span, 'hello! world')).toBe(true)
    })

    expect(span.firstChild).toBe(text)
    expect(text.data).toBe('hello! world')
  })

  it('keeps a surrogate pair in front of the caret whole', async () => {
    const { editor, span, text } = await setup()

    await act(async () => {
      text.data = 'hello 😀'
      ;(window.getSelection() as Selection).collapse(text, 8)
      editor.selection = {
        anchor: { path: [0, 0], offset: 8 },
        focus: { path: [0, 0], offset: 8 },
      }
    })

    await act(async () => {
      expect(insertAtCaret(editor, span, 'hello 😀!')).toBe(true)
    })

    expect(text.data).toBe('hello 😀!')
  })

  it('refuses changes that are not an insertion at the caret', async () => {
    const { editor, span } = await setup()

    expect(insertAtCaret(editor, span, 'HELLO WORLD')).toBe(false)
    expect(insertAtCaret(editor, span, 'hello worl')).toBe(false)
    expect(span.textContent).toBe('hello world')
  })

  it('refuses an expanded selection', async () => {
    const { editor, span, text } = await setup()

    await act(async () => {
      ;(window.getSelection() as Selection).setBaseAndExtent(text, 2, text, 4)
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 4 },
      })
    })

    expect(insertAtCaret(editor, span, 'heXYlo world')).toBe(false)
    expect(span.textContent).toBe('hello world')
  })
})
