import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Descendant, Editor, Transforms } from 'slate'
import * as SlateDOM from 'slate-dom'
import { Editable, ReactEditor, Slate, withReact } from '../src'

jest.mock('slate-dom', () => ({
  ...jest.requireActual('slate-dom'),
  IS_ANDROID: false,
  IS_CHROME: false,
}))

afterEach(() => jest.restoreAllMocks())

const setup = (
  container?: HTMLElement,
  getProps?: () => React.ComponentProps<typeof Editable>
) => {
  const editor = withReact(createEditor())
  const initialValue: Descendant[] = [{ children: [{ text: '正文' }] }]
  const tree = (revision: string) => (
    <Slate editor={editor} initialValue={initialValue}>
      <Editable
        {...getProps?.()}
        renderLeaf={({ attributes, children }) => (
          <span {...attributes} data-revision={revision}>
            {children}
          </span>
        )}
      />
    </Slate>
  )
  const view = render(tree('before'), { container })
  const textbox = view.container.querySelector<HTMLElement>('[role="textbox"]')!
  const leaf = textbox.querySelector('[data-slate-string]')!
  return {
    editor,
    textbox,
    leaf,
    rerender: () => view.rerender(tree('during')),
    unmount: view.unmount,
  }
}

const startComposition = async (fixture: ReturnType<typeof setup>) => {
  const { editor, textbox, leaf } = fixture
  await act(async () => {
    textbox.focus()
    Transforms.select(editor, Editor.end(editor, []))
  })

  const nativeText = leaf.firstChild as Text
  const selection = document.getSelection()!
  SlateDOM.IS_COMPOSING.set(editor, true)
  nativeText.appendData('pin')
  selection.collapse(nativeText, nativeText.length)
  return { nativeText, selection }
}

test('keeps preedit and its selection across a host render outside Chrome', async () => {
  const fixture = setup()
  const { editor, leaf, rerender } = fixture
  const { nativeText, selection } = await startComposition(fixture)
  rerender()

  expect(leaf.closest('[data-revision]')?.getAttribute('data-revision')).toBe(
    'during'
  )
  expect(leaf.firstChild).toBe(nativeText)
  expect(leaf.textContent).toBe('正文pin')
  expect(selection.anchorNode).toBe(nativeText)
  expect(selection.anchorOffset).toBe(5)
  expect(Editor.string(editor, [])).toBe('正文')

  await act(async () => {
    SlateDOM.IS_COMPOSING.set(editor, false)
    Transforms.insertText(editor, '拼')
  })
  expect(leaf.textContent).toBe('正文拼')
  expect(Editor.string(editor, [])).toBe('正文拼')
})

test.each([
  ['onDOMBeforeInput', () => ({ onDOMBeforeInput: () => {} })],
  ['ref', () => ({ ref: () => {} })],
])('keeps preedit when a host render passes a new %s', async (_, getProps) => {
  const fixture = setup(undefined, getProps)
  const { leaf, rerender } = fixture
  const { nativeText } = await startComposition(fixture)
  rerender()

  expect(leaf.firstChild).toBe(nativeText)
  expect(leaf.textContent).toBe('正文pin')
})

test('forgets the editor element on unmount', () => {
  const { editor, textbox, unmount } = setup()
  expect(ReactEditor.resolveDOMNode(editor, editor)).toBe(textbox)
  unmount()
  expect(ReactEditor.resolveDOMNode(editor, editor)).toBeNull()
})

test('reconciles an actual model edit during desktop composition', async () => {
  const fixture = setup()
  const { editor, leaf } = fixture
  const { nativeText } = await startComposition(fixture)

  await act(async () => {
    Transforms.insertText(editor, '!', { at: { path: [0, 0], offset: 0 } })
  })

  expect(SlateDOM.IS_COMPOSING.get(editor)).toBe(true)
  expect(leaf.textContent).toBe('!正文')
  expect(leaf.firstChild).not.toBe(nativeText)
})

test('preserves the Android composing node while model edits are buffered', async () => {
  jest.replaceProperty(
    jest.requireMock<typeof SlateDOM>('slate-dom'),
    'IS_ANDROID',
    true
  )
  const fixture = setup()
  const { editor, leaf, rerender } = fixture
  const { nativeText } = await startComposition(fixture)

  await act(async () => {
    Transforms.insertText(editor, '!', { at: { path: [0, 0], offset: 0 } })
  })

  expect(Editor.string(editor, [])).toBe('!正文')
  expect(leaf.textContent).toBe('正文pin')
  expect(leaf.firstChild).toBe(nativeText)

  SlateDOM.IS_COMPOSING.set(editor, false)
  rerender()
  expect(leaf.textContent).toBe('!正文')
})

test.each([false, true])('keeps shadow preedit (Android: %s)', isAndroid => {
  jest.replaceProperty(
    jest.requireMock<typeof SlateDOM>('slate-dom'),
    'IS_ANDROID',
    isAndroid
  )
  const host = document.createElement('div')
  document.body.appendChild(host)
  const shadowRoot = host.attachShadow({ mode: 'open' })
  const container = document.createElement('div')
  shadowRoot.appendChild(container)
  const { editor, leaf, rerender, unmount } = setup(container)

  try {
    const nativeText = leaf.firstChild as Text
    const getSelection = jest.fn(() => ({ anchorNode: nativeText }))
    Object.defineProperty(shadowRoot, 'getSelection', { value: getSelection })
    document.getSelection()!.collapse(host)
    expect(document.getSelection()!.anchorNode).toBe(host)
    SlateDOM.IS_COMPOSING.set(editor, true)
    nativeText.appendData('pin')

    rerender()
    expect(getSelection).toHaveBeenCalled()
    expect(leaf.firstChild).toBe(nativeText)
    expect(leaf.textContent).toBe('正文pin')
  } finally {
    unmount()
    host.remove()
  }
})
