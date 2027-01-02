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

describe('editing the tree during the iteration', () => {
  const paragraph = (text: string) =>
    ({ type: 'paragraph', children: [{ text }] }) as Element
  const isParagraph = (n: Node) =>
    Node.isElement(n) && (n as { type?: string }).type === 'paragraph'
  const quote = (text: string) => ({
    type: 'quote',
    children: [paragraph(text)],
  })
  const take = <T>(entries: Iterable<T>, edit: (entry: T) => void) => {
    let count = 0
    for (const entry of entries) {
      assert.ok(++count <= 10, 'the iteration does not end')
      edit(entry)
    }
  }

  for (const reverse of [false, true]) {
    const direction = reverse ? 'in reverse' : 'forward'

    it(`wraps each match of Editor.nodes once ${direction}`, () => {
      const editor = createRepeatedEditor([paragraph('one'), paragraph('two')])
      take(
        Editor.nodes(editor, { at: [], match: isParagraph, reverse }),
        ([, path]) =>
          Transforms.wrapNodes(
            editor,
            { type: 'quote', children: [] } as Element,
            { at: path }
          )
      )
      assert.deepStrictEqual(editor.children, [quote('one'), quote('two')])
    })

    it(`wraps each match of Node.elements once ${direction}`, () => {
      const editor = createRepeatedEditor([paragraph('one'), paragraph('two')])
      take(Node.elements(editor, { reverse }), ([node, path]) => {
        if (isParagraph(node)) {
          Transforms.wrapNodes(
            editor,
            { type: 'quote', children: [] } as Element,
            { at: path }
          )
        }
      })
      assert.deepStrictEqual(editor.children, [quote('one'), quote('two')])
    })
  }

  it('returns each element once when a node is inserted before it', () => {
    const editor = createRepeatedEditor([paragraph('one'), paragraph('two')])
    const texts: string[] = []
    take(Node.elements(editor), ([node, path]) => {
      texts.push(Node.string(node))
      Transforms.insertNodes(editor, paragraph('new'), { at: path })
    })
    assert.deepStrictEqual(texts, ['one', 'two'])
  })

  it('ends when a node is inserted before the same object at several paths', () => {
    const editor = createRepeatedEditor([cell, cell, cell])
    take(Node.elements(editor), ([, path]) =>
      Transforms.insertNodes(editor, paragraph('new'), { at: path })
    )
    assert.strictEqual(editor.children.filter(n => n === cell).length, 3)
  })
})
