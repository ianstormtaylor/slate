import assert from 'assert'
import { createEditor, Editor, Element, Node, Transforms } from 'slate'

const cell = { type: 'cell', children: [{ text: 'one' }] } as Element
const row = { type: 'row', children: [cell, cell] } as Element

const createRepeatedEditor = (children: Element[]) => {
  const editor = createEditor()
  editor.children = children
  return editor
}

describe('the same node object at several paths', () => {
  const paths = [
    [],
    [0],
    [0, 0],
    [0, 0, 0],
    [0, 1],
    [0, 1, 0],
    [1],
    [1, 0],
    [1, 0, 0],
    [1, 1],
    [1, 1, 0],
  ]

  it('is returned at every path', () => {
    const editor = createRepeatedEditor([row, row])
    assert.deepStrictEqual(
      Array.from(Node.nodes(editor), ([, path]) => path),
      paths
    )
  })

  it('is returned at every path in reverse', () => {
    const editor = createRepeatedEditor([row, row])
    assert.deepStrictEqual(
      Array.from(Node.nodes(editor, { reverse: true }), ([, path]) => path),
      [
        [],
        [1],
        [1, 1],
        [1, 1, 0],
        [1, 0],
        [1, 0, 0],
        [0],
        [0, 1],
        [0, 1, 0],
        [0, 0],
        [0, 0, 0],
      ]
    )
  })

  it('counts each time in the text of the editor', () => {
    const editor = createRepeatedEditor([row])
    assert.strictEqual(Editor.string(editor, []), 'oneone')
  })

  it('lets the caret move from one to the next', () => {
    const editor = createRepeatedEditor([row])
    Transforms.select(editor, { path: [0, 0, 0], offset: 3 })
    Transforms.move(editor)
    const point = { path: [0, 1, 0], offset: 0 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('gets a mark everywhere in the selection', () => {
    const editor = createRepeatedEditor([cell, cell, cell])
    Transforms.select(editor, [])
    Editor.addMark(editor, 'bold', true)
    const marked = { type: 'cell', children: [{ text: 'one', bold: true }] }
    assert.deepStrictEqual(editor.children, [marked, marked, marked])
  })
})
