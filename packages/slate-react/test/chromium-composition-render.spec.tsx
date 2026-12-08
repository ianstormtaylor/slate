import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Descendant, Editor, Transforms } from 'slate'
import { IS_COMPOSING } from 'slate-dom'
import { Editable, Slate, withReact } from '../src'

jest.mock('slate-dom', () => ({
  ...jest.requireActual('slate-dom'),
  IS_CHROME: true,
}))

test('keeps Chromium preedit and its selection across a host render', async () => {
  const editor = withReact(createEditor())
  const initialValue: Descendant[] = [{ children: [{ text: '正文' }] }]
  const tree = (revision: string) => (
    <Slate editor={editor} initialValue={initialValue}>
      <Editable
        renderLeaf={({ attributes, children }) => (
          <span {...attributes} data-revision={revision}>
            {children}
          </span>
        )}
      />
    </Slate>
  )
  const view = render(tree('before'))
  const textbox = view.getByRole('textbox')
  await act(async () => {
    textbox.focus()
    Transforms.select(editor, Editor.end(editor, []))
  })

  const leaf = textbox.querySelector('[data-slate-string]')!
  const nativeText = leaf.firstChild as Text
  const selection = document.getSelection()!
  IS_COMPOSING.set(editor, true)
  nativeText.appendData('pin')
  selection.collapse(nativeText, nativeText.length)
  view.rerender(tree('during'))

  expect(leaf.closest('[data-revision]')?.getAttribute('data-revision')).toBe(
    'during'
  )
  expect(leaf.firstChild).toBe(nativeText)
  expect(leaf.textContent).toBe('正文pin')
  expect(selection.anchorNode).toBe(nativeText)
  expect(selection.anchorOffset).toBe(5)
  expect(Editor.string(editor, [])).toBe('正文')

  await act(async () => {
    IS_COMPOSING.set(editor, false)
    Transforms.insertText(editor, '拼')
  })
  expect(leaf.textContent).toBe('正文拼')
  expect(Editor.string(editor, [])).toBe('正文拼')
})
