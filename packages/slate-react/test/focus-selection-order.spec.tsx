import React from 'react'
import { createEditor, Descendant, Transforms } from 'slate'
import { IS_FOCUSED } from 'slate-dom'
import { act, render } from '@testing-library/react'
import { Editable, ReactEditor, Slate, withReact } from '../src'

const initialValue: Descendant[] = [
  { type: 'paragraph', children: [{ text: 'hello world' }] } as Descendant,
]

describe('ReactEditor.focus', () => {
  test('restores the DOM selection with setBaseAndExtent after focusing the editable', async () => {
    const editor = withReact(createEditor())

    act(() => {
      render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
        </Slate>
      )
    })

    await act(async () => {
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 6 },
        focus: { path: [0, 0], offset: 6 },
      })
    })

    const el = ReactEditor.toDOMNode(editor, editor)
    const calls: string[] = []
    const focus = jest
      .spyOn(el, 'focus')
      .mockImplementation(() => calls.push('focus'))
    const setBaseAndExtent = jest
      .spyOn(Selection.prototype, 'setBaseAndExtent')
      .mockImplementation(() => calls.push('setBaseAndExtent'))

    act(() => {
      ReactEditor.focus(editor)
    })

    expect(calls).toEqual(['focus', 'setBaseAndExtent'])
    focus.mockRestore()
    setBaseAndExtent.mockRestore()
  })

  test('restores the selection through the ShadowRoot inside Shadow DOM', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const shadowRoot = host.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    shadowRoot.appendChild(container)
    const editor = withReact(createEditor())

    await act(async () => {
      render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
        </Slate>,
        { container }
      )
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 6 },
        focus: { path: [0, 0], offset: 6 },
      })
    })

    const textNode = container.querySelector('[data-slate-string]')!.firstChild!
    const shadowSelection = {
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
    }
    Object.defineProperty(shadowRoot, 'getSelection', {
      value: () => shadowSelection,
      configurable: true,
    })
    IS_FOCUSED.set(editor, false)

    act(() => {
      ReactEditor.focus(editor)
    })

    expect(IS_FOCUSED.get(editor)).toBe(true)
    expect(shadowSelection.removeAllRanges).toHaveBeenCalledTimes(1)
    expect(shadowSelection.addRange).toHaveBeenCalledTimes(1)
    const domRange = shadowSelection.addRange.mock.calls[0][0] as Range
    expect(domRange.startContainer).toBe(textNode)
    expect(domRange.startOffset).toBe(6)
    expect(domRange.collapsed).toBe(true)
    host.remove()
  })

  test('restores the selection with setBaseAndExtent when ShadowRoot.getSelection is unavailable', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const shadowRoot = host.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    shadowRoot.appendChild(container)
    const editor = withReact(createEditor())

    await act(async () => {
      render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
        </Slate>,
        { container }
      )
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 9 },
        focus: { path: [0, 0], offset: 3 },
      })
    })

    const textNode = container.querySelector('[data-slate-string]')!.firstChild!
    const docSelection = {
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
      setBaseAndExtent: jest.fn(),
    }
    const getSelectionSpy = jest
      .spyOn(document, 'getSelection')
      .mockReturnValue(docSelection as unknown as Selection)
    IS_FOCUSED.set(editor, false)

    act(() => {
      ReactEditor.focus(editor)
    })

    expect(IS_FOCUSED.get(editor)).toBe(true)
    expect(docSelection.setBaseAndExtent).toHaveBeenCalledTimes(1)
    expect(docSelection.setBaseAndExtent).toHaveBeenCalledWith(
      textNode,
      9,
      textNode,
      3
    )
    expect(docSelection.removeAllRanges).not.toHaveBeenCalled()
    expect(docSelection.addRange).not.toHaveBeenCalled()
    getSelectionSpy.mockRestore()
    host.remove()
  })

  test('restores a forward expanded selection with setBaseAndExtent from ShadowRoot.getSelection', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const shadowRoot = host.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    shadowRoot.appendChild(container)
    const editor = withReact(createEditor())

    await act(async () => {
      render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
        </Slate>,
        { container }
      )
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 8 },
      })
    })

    const textNode = container.querySelector('[data-slate-string]')!.firstChild!
    const shadowSelection = {
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
      setBaseAndExtent: jest.fn(),
    }
    Object.defineProperty(shadowRoot, 'getSelection', {
      value: () => shadowSelection,
      configurable: true,
    })
    IS_FOCUSED.set(editor, false)

    act(() => {
      ReactEditor.focus(editor)
    })

    expect(IS_FOCUSED.get(editor)).toBe(true)
    expect(shadowSelection.setBaseAndExtent).toHaveBeenCalledTimes(1)
    expect(shadowSelection.setBaseAndExtent).toHaveBeenCalledWith(
      textNode,
      2,
      textNode,
      8
    )
    expect(shadowSelection.removeAllRanges).not.toHaveBeenCalled()
    expect(shadowSelection.addRange).not.toHaveBeenCalled()
    host.remove()
  })
})
