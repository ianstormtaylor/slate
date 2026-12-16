import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const block = (text: string) => ({ children: [{ text }] })

describe('removing missing properties', () => {
  it('keeps a pending redo when the block has no alignment', () => {
    const editor = withHistory(createEditor())
    editor.children = [block('abc')]
    Transforms.insertText(editor, '!', { at: Editor.end(editor, []) })
    editor.undo()
    const count = editor.operations.length

    Transforms.unsetNodes(editor, 'align', { at: [0] })

    assert.strictEqual(editor.operations.length, count)
    assert.strictEqual(editor.history.undos.length, 0)
    editor.redo()
    assert.deepStrictEqual(editor.children, [block('abc!')])
  })

  it('only changes the blocks that have a property to remove', () => {
    const editor = withHistory(createEditor())
    const original = [block('left'), { ...block('right'), align: 'right' }]
    editor.children = original

    Transforms.unsetNodes(editor, ['align', 'indent'], {
      at: Editor.range(editor, []),
    })

    assert.deepStrictEqual(editor.operations, [
      {
        type: 'set_node',
        path: [1],
        properties: { align: 'right' },
        newProperties: {},
      },
    ])
    assert.deepStrictEqual(editor.children, [block('left'), block('right')])
    editor.undo()
    assert.deepStrictEqual(editor.children, original)
  })

  it('does not split unmarked text or clear redo when removing a mark', () => {
    const editor = withHistory(createEditor())
    editor.children = [block('abc')]
    Transforms.insertText(editor, '!', { at: Editor.end(editor, []) })
    editor.undo()
    const selection = {
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 1 },
    }
    Transforms.select(editor, selection)
    const count = editor.operations.length

    Editor.removeMark(editor, 'bold')

    assert.strictEqual(editor.operations.length, count)
    assert.deepStrictEqual(editor.selection, selection)
    editor.redo()
    assert.deepStrictEqual(editor.children, [block('abc!')])
  })
})
