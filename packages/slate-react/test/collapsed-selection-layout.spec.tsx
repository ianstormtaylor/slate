import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor } from 'slate'
import { DOMEditor } from 'slate-dom'
import { Editable, Slate, withReact } from '../src'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

describe('toSlateRange', () => {
  it('does not read Selection.isCollapsed for a single-range selection', async () => {
    const editor = withReact(createEditor())
    const view = render(
      <Slate editor={editor} initialValue={[{ children: [{ text: 'hello' }] }]}>
        <Editable />
      </Slate>
    )
    const text = view.container.querySelector('[data-slate-string]')!
      .firstChild as Text
    const selection = window.getSelection()!

    await act(async () => {
      selection.collapse(text, 2)
    })

    Object.defineProperty(selection, 'isCollapsed', {
      configurable: true,
      get() {
        throw new Error('Selection.isCollapsed must not be read')
      },
    })

    expect(
      DOMEditor.toSlateRange(editor, selection, {
        exactMatch: false,
        suppressThrow: false,
      })
    ).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 2 },
    })
  })
})
