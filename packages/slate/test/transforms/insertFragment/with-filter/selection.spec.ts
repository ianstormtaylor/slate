import assert from 'assert'
import {
  createEditor,
  Editor,
  InsertFragmentFilter,
  Node,
  Transforms,
} from 'slate'
import { withHistory } from 'slate-history'

const block = (text: string) => ({ children: [{ text }] })
const image = { ...block(''), type: 'image' }
const excludeImages = (node: Node) =>
  !Node.isElement(node) || node.type !== 'image'

describe('filtered pastes', () => {
  for (const backward of [false, true]) {
    it(`leaves the selected text and redo stack intact (backward: ${backward})`, () => {
      const editor = withHistory(createEditor())
      editor.children = [block('hello')]
      editor.isVoid = node => node.type === 'image'
      Transforms.insertText(editor, '!', { at: Editor.end(editor, []) })
      editor.undo()
      const start = { path: [0, 0], offset: 1 }
      const end = { path: [0, 0], offset: 4 }
      const selection = backward
        ? { anchor: end, focus: start }
        : { anchor: start, focus: end }
      Transforms.select(editor, selection)
      const count = editor.operations.length

      Transforms.insertFragment(editor, [image], { filter: excludeImages })

      assert.deepStrictEqual(editor.children, [block('hello')])
      assert.deepStrictEqual(editor.selection, selection)
      assert.strictEqual(editor.operations.length, count)
      assert.strictEqual(editor.history.undos.length, 0)
      editor.redo()
      assert.deepStrictEqual(editor.children, [block('hello!')])
    })
  }

  it('drops a block whose children were rejected before deleting an explicit range', () => {
    const editor = createEditor()
    editor.children = [block('one'), block('two'), block('keep')]
    Transforms.select(editor, Editor.end(editor, [2]))
    const selection = editor.selection
    const count = editor.operations.length

    Transforms.insertFragment(editor, [block('skip')], {
      at: Editor.range(editor, [0], [1]),
      filter: node => !Node.isText(node),
    })

    assert.deepStrictEqual(editor.children, [
      block('one'),
      block('two'),
      block('keep'),
    ])
    assert.deepStrictEqual(editor.selection, selection)
    assert.strictEqual(editor.operations.length, count)
  })

  it('preserves the range when a filter throws', () => {
    const editor = createEditor()
    editor.children = [block('keep')]
    Transforms.select(editor, Editor.range(editor, [0]))
    const selection = editor.selection
    const error = new Error('rejected')

    assert.throws(
      () =>
        editor.insertFragment([block('skip')], {
          filter() {
            throw error
          },
        }),
      thrown => thrown === error
    )
    assert.deepStrictEqual(editor.children, [block('keep')])
    assert.deepStrictEqual(editor.selection, selection)
  })

  it('does not move an inline boundary caret when nothing will be inserted', () => {
    const editor = createEditor()
    editor.isInline = node => node.type === 'link'
    editor.inlineEdgeAffinity = () => 'inside'
    editor.children = [
      {
        children: [
          { text: 'a' },
          { ...block('b'), type: 'link' },
          { text: 'c' },
        ],
      },
    ]
    Transforms.select(editor, Editor.end(editor, [0, 0]))
    const selection = editor.selection
    const count = editor.operations.length

    Transforms.insertFragment(editor, [image], { filter: excludeImages })

    assert.deepStrictEqual(editor.selection, selection)
    assert.strictEqual(editor.operations.length, count)
  })

  it('checks whether the destination is empty before replacing its contents', () => {
    const editor = createEditor()
    const heading = { ...block('T'), type: 'h1' }
    const filter: InsertFragmentFilter = (node, { blockEntry }) =>
      !Node.isElement(node) ||
      node.type !== 'h1' ||
      Editor.isEmpty(editor, blockEntry[0])

    editor.children = [block('hello')]
    Transforms.select(editor, Editor.range(editor, [0]))
    const selection = editor.selection
    Transforms.insertFragment(editor, [heading], { filter })

    assert.deepStrictEqual(editor.children, [block('hello')])
    assert.deepStrictEqual(editor.selection, selection)

    Transforms.delete(editor)
    Transforms.insertFragment(editor, [heading], { filter })
    assert.deepStrictEqual(editor.children, [heading])
  })

  it('filters each visited node once against the original start block', () => {
    const editor = createEditor()
    const first = block('one')
    editor.children = [first, block('two')]
    Transforms.select(editor, {
      anchor: { path: [1, 0], offset: 1 },
      focus: { path: [0, 0], offset: 1 },
    })
    const kept = block('X')
    const seen: Node[] = []

    Transforms.insertFragment(editor, [image, kept], {
      filter(node, { blockEntry }) {
        assert.strictEqual(blockEntry[0], first)
        assert.deepStrictEqual(blockEntry[1], [0])
        seen.push(node)
        return excludeImages(node)
      },
    })

    assert.deepStrictEqual(seen, [image, kept, kept.children[0]])
    assert.deepStrictEqual(editor.children, [block('oXwo')])
    const point = { path: [0, 0], offset: 2 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })
})
