import assert from 'assert'
import { createEditor, Editor, Path, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })

describe('applying operations with live refs', () => {
  it('keeps the original insertion target after a rejected move', () => {
    const editor = createEditor()
    editor.children = [block('apple'), block('bear')]
    const path = Editor.pathRef(editor, [0])
    const point = Editor.pointRef(editor, Editor.start(editor, [1]))
    const range = Editor.range(editor, [0])
    const tracked = Editor.rangeRef(editor, range)

    assert.throws(
      () => Transforms.moveNodes(editor, { at: [0], to: [1, 2] }),
      /past the end/
    )
    assert.strictEqual(editor.operations.length, 0)
    Transforms.insertText(editor, '!', { at: point.unref()! })
    assert.deepStrictEqual(editor.children, [block('apple'), block('!bear')])
    assert.deepStrictEqual(path.unref(), [0])
    assert.deepStrictEqual(tracked.unref(), range)
  })

  it('does not lose pending normalization work when a move fails', () => {
    const editor = createEditor()
    editor.children = [block('a'), block('b')]
    const visited: Path[] = []
    editor.normalizeNode = ([, path]) => visited.push(path)

    Editor.withoutNormalizing(editor, () => {
      Transforms.insertText(editor, '!', { at: Editor.end(editor, [1]) })
      assert.throws(
        () => editor.apply({ type: 'move_node', path: [0], newPath: [5] }),
        /past the end/
      )
    })

    assert.deepStrictEqual(visited, [[1, 0], [1], []])
  })

  it('keeps a null-affinity point registered when a split is rejected', () => {
    const editor = createEditor()
    editor.children = [block('ab')]
    const point = { path: [0, 0], offset: 1 }
    const ref = Editor.pointRef(editor, point, { affinity: null })
    assert.throws(
      () =>
        editor.apply({
          type: 'split_node',
          path: point.path,
          position: point.offset,
          properties: { text: 'invalid' },
        }),
      /Cannot set the "text" property/
    )
    assert(Editor.pointRefs(editor).has(ref))
    assert.deepStrictEqual(ref.unref(), point)
  })

  it('reads dirty paths before a move and updates refs before normalizing', () => {
    const editor = createEditor()
    editor.children = [block('a'), block('b')]
    const ref = Editor.pathRef(editor, [0])
    const { getDirtyPaths } = editor
    editor.getDirtyPaths = op => {
      assert.strictEqual(Editor.string(editor, [0]), 'a')
      return getDirtyPaths(op)
    }
    editor.normalizeNode = () => {
      assert.deepStrictEqual(ref.current, [1])
      throw new Error('normalization failed')
    }

    assert.throws(
      () => editor.apply({ type: 'move_node', path: [0], newPath: [1] }),
      /normalization failed/
    )
    assert.deepStrictEqual(ref.unref(), [1])
    assert.strictEqual(Editor.string(editor, [1]), 'a')
  })
})
