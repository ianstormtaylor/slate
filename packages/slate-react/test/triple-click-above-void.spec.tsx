import React from 'react'
import { act, fireEvent, render } from '@testing-library/react'
import { createEditor, Descendant } from 'slate'
import { Editable, Slate, withReact } from '../src'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  configurable: true,
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

const paragraph = (...texts: object[]) =>
  ({ type: 'paragraph', children: texts }) as Descendant
const image = { type: 'image', children: [{ text: '' }] } as Descendant

const clickAbove = async (below: Descendant, detail: number) => {
  const editor = withReact(createEditor())
  editor.isVoid = element => (element as { type?: string }).type === 'image'
  const { container } = render(
    <Slate
      editor={editor}
      initialValue={[
        paragraph({ text: 'one ' }, { text: 'two', bold: true }),
        below,
      ]}
    >
      <Editable />
    </Slate>
  )
  const [start, , end] = Array.from(
    container.querySelectorAll('[data-slate-string], [data-slate-zero-width]')
  )
  await act(async () => {
    container.querySelector<HTMLElement>('[data-slate-editor]')!.focus()
    document
      .getSelection()!
      .setBaseAndExtent(start.firstChild!, 0, end.firstChild!, 0)
    fireEvent.click(start, { detail })
  })
  return editor.selection
}

describe('triple-clicking a top-level block', () => {
  const anchor = { path: [0, 0], offset: 0 }

  it('selects only the block when the selection ends in a void', async () => {
    expect(await clickAbove(image, 3)).toEqual({
      anchor,
      focus: { path: [0, 1], offset: 3 },
    })
  })

  it('keeps the hanging selection above a text block', async () => {
    expect(await clickAbove(paragraph({ text: 'three' }), 3)).toEqual({
      anchor,
      focus: { path: [1, 0], offset: 0 },
    })
  })

  it('keeps a selection into the void after a single click', async () => {
    expect(await clickAbove(image, 1)).toEqual({
      anchor,
      focus: { path: [1, 0], offset: 0 },
    })
  })
})
