import React from 'react'
import { createEditor, Descendant, Transforms } from 'slate'
import { IS_FOCUSED } from 'slate-dom'
import { act, render } from '@testing-library/react'
import { Editable, Slate, withReact } from '../src'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

const initialValue: Descendant[] = [{ children: [{ text: 'hello world' }] }]

const setup = async (replaceLeaf = false) => {
  const editor = withReact(createEditor())
  const element = (revision: number) => (
    <Slate editor={editor} initialValue={initialValue}>
      <Editable
        data-revision={revision}
        renderLeaf={({ attributes, children }) =>
          React.createElement(
            replaceLeaf && revision ? 'em' : 'span',
            attributes,
            children
          )
        }
      />
    </Slate>
  )
  const view = render(element(0))
  const editable = view.container.querySelector(
    '[contenteditable="true"]'
  ) as HTMLElement
  const text = editable.querySelector('[data-slate-string]')!.firstChild!
  const selection = window.getSelection()!

  await act(async () => {
    editable.focus()
    IS_FOCUSED.set(editor, true)
    selection.collapse(text, 0)
    Transforms.select(editor, { path: [0, 0], offset: 0 })
  })
  await act(async () => {
    jest.advanceTimersByTime(101)
  })

  return {
    editor,
    selection,
    text,
    rerender: () => view.rerender(element(1)),
  }
}

describe('Editable with a newer DOM selection', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  test('preserves the native selection before selectionchange fires', async () => {
    const { editor, selection, text, rerender } = await setup()

    await act(async () => {
      selection.extend(text, 2)
      expect(editor.selection?.focus.offset).toBe(0)
      rerender()
    })

    expect(selection.toString()).toBe('he')
    expect(editor.selection?.focus.offset).toBe(2)
  })

  test('preserves a native selection newer than the last selectionchange read', async () => {
    const { editor, selection, text, rerender } = await setup()

    await act(async () => {
      selection.extend(text, 1)
      document.dispatchEvent(new Event('selectionchange'))
      jest.advanceTimersByTime(1)
      expect(editor.selection?.focus.offset).toBe(1)
      selection.extend(text, 2)
      rerender()
    })

    expect(selection.toString()).toBe('he')
    expect(editor.selection?.focus.offset).toBe(2)
  })

  test('restores the model selection after the rendered leaf is replaced', async () => {
    const { editor, selection, text, rerender } = await setup(true)

    await act(async () => {
      Transforms.select(editor, { path: [0, 0], offset: 4 })
    })
    await act(async () => {
      jest.advanceTimersByTime(101)
    })
    expect(selection.focusOffset).toBe(4)

    rerender()

    expect(text.isConnected).toBe(false)
    expect(selection.isCollapsed).toBe(true)
    expect(selection.focusOffset).toBe(4)
    expect(editor.selection?.focus.offset).toBe(4)
  })

  test('applies a programmatic selection instead of an unreported native selection', async () => {
    const { editor, selection, text, rerender } = await setup()

    await act(async () => {
      selection.extend(text, 2)
      Transforms.select(editor, { path: [0, 0], offset: 4 })
      rerender()
    })

    expect(selection.isCollapsed).toBe(true)
    expect(selection.focusOffset).toBe(4)
    expect(editor.selection?.focus.offset).toBe(4)
  })
})
