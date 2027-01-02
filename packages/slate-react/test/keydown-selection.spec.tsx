import React from 'react'
import { createEditor, Descendant, Transforms } from 'slate'
import { act, fireEvent, render } from '@testing-library/react'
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

const setup = async () => {
  const editor = withReact(createEditor())
  const offsets: (number | undefined)[] = []
  const { container } = render(
    <Slate editor={editor} initialValue={initialValue}>
      <Editable
        onKeyDown={() => {
          offsets.push(editor.selection?.anchor.offset)
        }}
      />
    </Slate>
  )
  const editable = container.querySelector<HTMLElement>(
    '[contenteditable="true"]'
  )!
  const text = editable.querySelector('[data-slate-string]')!.firstChild!
  const moveCaret = (offset: number) => {
    window.getSelection()!.collapse(text, offset)
    fireEvent(document, new Event('selectionchange'))
  }

  await act(async () => {
    editable.focus()
    moveCaret(0)
    jest.advanceTimersByTime(101)
  })
  expect(editor.selection?.anchor.offset).toBe(0)

  return { editor, editable, moveCaret, offsets }
}

describe('a key pressed right after the caret moved', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  test('starts from the new caret before the move is scheduled', async () => {
    const { editor, editable, moveCaret, offsets } = await setup()

    await act(async () => {
      moveCaret(5)
      fireEvent.keyDown(editable, { key: 'ArrowRight', which: 39 })
    })

    expect(offsets).toEqual([5])
    expect(editor.selection?.anchor.offset).toBe(6)
  })

  test('starts from the new caret while the move is throttled', async () => {
    const { editor, editable, moveCaret, offsets } = await setup()

    await act(async () => {
      moveCaret(2)
      jest.advanceTimersByTime(1)
    })
    await act(async () => {
      moveCaret(5)
      jest.advanceTimersByTime(1)
    })
    expect(editor.selection?.anchor.offset).toBe(2)

    await act(async () => {
      fireEvent.keyDown(editable, { key: 'ArrowRight', which: 39 })
    })

    expect(offsets).toEqual([5])
    expect(editor.selection?.anchor.offset).toBe(6)
  })
})

test('a key pressed with the selection ending in a mention selects around it', async () => {
  const editor = withReact(createEditor())
  editor.isInline = node => 'type' in node && node.type === 'mention'
  editor.isVoid = editor.isInline
  const mention = { type: 'mention', children: [{ text: '' }] }
  const { container } = render(
    <Slate
      editor={editor}
      initialValue={[{ children: [{ text: 'one' }, mention, { text: 'two' }] }]}
    >
      <Editable />
    </Slate>
  )
  const anchor = { path: [0, 2], offset: 2 }

  await act(async () =>
    Transforms.select(editor, { anchor, focus: { path: [0, 1, 0], offset: 0 } })
  )
  await act(async () => {
    fireEvent.keyDown(container.querySelector('[contenteditable="true"]')!, {
      key: 'x',
    })
  })

  expect(editor.selection).toEqual({
    anchor,
    focus: { path: [0, 0], offset: 3 },
  })
})
