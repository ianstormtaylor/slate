import React from 'react'
import { createEditor, Descendant, Element, Transforms } from 'slate'
import { act, render } from '@testing-library/react'
import { Editable, ReactEditor, Slate, withReact } from '../src'

const paragraph = (text: string) =>
  ({ type: 'paragraph', children: [{ text }] }) as Element

const setup = () => {
  const editor = withReact(createEditor())
  editor.children = [paragraph('start')]
  return editor
}

describe('inserting node objects that are already in use', () => {
  test('inserting the same object twice inserts two distinct nodes', () => {
    const editor = setup()
    const template = paragraph('template')

    Transforms.insertNodes(editor, template, { at: [1] })
    Transforms.insertNodes(editor, template, { at: [2] })

    expect(editor.children[1]).not.toBe(editor.children[2])
    expect(editor.children[1]).toEqual(editor.children[2])
    expect((editor.children[1] as Element).children[0]).not.toBe(
      (editor.children[2] as Element).children[0]
    )
  })

  test('the first insertion keeps the object it was given', () => {
    const editor = setup()
    const node = paragraph('fresh')

    Transforms.insertNodes(editor, node, { at: [1] })

    expect(editor.children[1]).toBe(node)
  })

  test('re-inserting a rendered node does not duplicate React keys', () => {
    const editor = withReact(createEditor())
    const initialValue: Descendant[] = [paragraph('one'), paragraph('two')]
    const errors: string[] = []
    const error = jest
      .spyOn(console, 'error')
      .mockImplementation((...args) => errors.push(args.join(' ')))

    act(() => {
      render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
        </Slate>
      )
    })

    act(() => {
      Transforms.insertNodes(editor, editor.children[0] as Element, { at: [2] })
    })

    error.mockRestore()
    expect(editor.children[2]).not.toBe(editor.children[0])
    expect(errors.filter(message => message.includes('same key'))).toEqual([])
  })

  test('repeating an object inside an inserted node inserts distinct nodes', () => {
    const editor = setup()
    const cell = paragraph('')
    const row = { type: 'row', children: [cell, cell, cell] } as Element

    Transforms.insertNodes(editor, row, { at: [1] })

    const { children } = editor.children[1] as Element
    expect(editor.children[1]).toEqual(row)
    expect(new Set(children).size).toBe(3)
    expect(new Set(children.map(c => (c as Element).children[0])).size).toBe(3)
  })

  test('each node of an initialValue that repeats an object has its own path', () => {
    const editor = withReact(createEditor())
    const cell = paragraph('cell')
    const row = { type: 'row', children: [cell, cell, cell] } as Element
    const errors: string[] = []
    const error = jest
      .spyOn(console, 'error')
      .mockImplementation((...args) => errors.push(args.join(' ')))

    const { container } = render(
      <Slate editor={editor} initialValue={[row]}>
        <Editable />
      </Slate>
    )

    error.mockRestore()
    expect(errors.filter(message => message.includes('same key'))).toEqual([])

    const strings = container.querySelectorAll('[data-slate-string]')
    const paths = Array.from(strings).map(
      string =>
        ReactEditor.toSlatePoint(editor, [string.firstChild!, 1], {
          exactMatch: false,
          suppressThrow: false,
        }).path
    )
    expect(paths).toEqual([
      [0, 0, 0],
      [0, 1, 0],
      [0, 2, 0],
    ])
  })
})
