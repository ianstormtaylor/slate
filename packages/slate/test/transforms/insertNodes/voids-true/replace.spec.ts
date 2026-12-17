import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const atom = (text: string) => ({ type: 'atom', children: [{ text }] })

describe('insertNodes with voids enabled', () => {
  for (const batchDirty of [true, false]) {
    it(`replaces part of a void without editing its neighbor (batchDirty: ${batchDirty})`, () => {
      const editor = createEditor()
      editor.isVoid = node => node.type === 'atom'
      const neighbor = { children: [{ text: 'keep' }] }
      editor.children = [atom('abcd'), neighbor]
      const selection = Editor.range(editor, [1])
      Transforms.select(editor, selection)

      Transforms.insertNodes(
        editor,
        { text: 'X' },
        {
          at: {
            anchor: { path: [0, 0], offset: 3 },
            focus: { path: [0, 0], offset: 1 },
          },
          voids: true,
          batchDirty,
        }
      )

      assert.deepStrictEqual(editor.children, [atom('aXd'), neighbor])
      assert.deepStrictEqual(editor.selection, selection)
      assert.strictEqual(Editor.pointRefs(editor).size, 0)
    })
  }

  it('keeps a valid insertion point inside the only void block', () => {
    const editor = createEditor()
    editor.isVoid = node => node.type === 'atom'
    editor.children = [atom('ab')]
    Transforms.select(editor, Editor.range(editor, [0]))

    Transforms.insertNodes(editor, { text: 'X' }, { voids: true })

    assert.deepStrictEqual(editor.children, [atom('X')])
    const point = Editor.end(editor, [0])
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('replaces a hanging selection across two empty voids', () => {
    const editor = createEditor()
    editor.isVoid = node => node.type === 'atom'
    editor.children = [atom(''), atom('')]
    Transforms.select(editor, Editor.range(editor, [0], [1]))

    Transforms.insertNodes(
      editor,
      { text: 'X' },
      { voids: true, hanging: true }
    )

    assert.deepStrictEqual(editor.children, [atom('X')])
    const point = Editor.end(editor, [0])
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('keeps the chosen end of a hanging range when deleting it', () => {
    const editor = createEditor()
    editor.children = [
      { children: [{ text: 'first' }] },
      { children: [{ text: 'next' }] },
    ]
    Transforms.select(editor, {
      anchor: Editor.start(editor, [0]),
      focus: Editor.start(editor, [1]),
    })

    Transforms.insertNodes(
      editor,
      { text: 'X' },
      { hanging: true, voids: true }
    )

    assert.deepStrictEqual(editor.children, [{ children: [{ text: 'Xnext' }] }])
  })
})
