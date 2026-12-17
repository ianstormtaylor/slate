import assert from 'assert'
import { createEditor, Editor, Text, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const block = (text: string) => ({ children: [{ text }] })

describe('removing missing properties', () => {
  const middle = (marks: Partial<Text> = {}) => {
    const editor = createEditor()
    editor.children = [{ children: [{ text: 'abc', ...marks }] }]
    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 1 },
      focus: { path: [0, 0], offset: 2 },
    })
    return editor
  }
  const split = { split: true, match: Text.isText }

  it('unsets a mark when only one requested key is present', () => {
    const editor = middle({ bold: true })
    Transforms.unsetNodes(editor, ['bold', 'italic'], split)
    assert.deepStrictEqual(editor.children, [
      {
        children: [
          { text: 'a', bold: true },
          { text: 'b' },
          { text: 'c', bold: true },
        ],
      },
    ])
  })

  it('sets a mark alongside a missing property', () => {
    const editor = middle()
    Transforms.setNodes(editor, { italic: null, bold: true }, split)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'a' }, { text: 'b', bold: true }, { text: 'c' }] },
    ])
  })

  it('removes omitted properties when replacing marks', () => {
    const editor = middle({ bold: true })
    Transforms.setNodes(editor, { italic: null }, { ...split, replace: true })
    assert.deepStrictEqual(editor.children, [
      {
        children: [
          { text: 'a', bold: true },
          { text: 'b' },
          { text: 'c', bold: true },
        ],
      },
    ])
  })

  it('computes properties on the split text', () => {
    const editor = middle()
    Transforms.setNodes(
      editor,
      node => {
        assert.strictEqual(node.text, 'b')
        return { bold: true as const }
      },
      split
    )
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'a' }, { text: 'b', bold: true }, { text: 'c' }] },
    ])
  })

  it('reads a mark getter only when applying it to the split text', () => {
    const editor = middle()
    let reads = 0
    const marks = {
      get bold(): true | null {
        return ++reads === 1 ? true : null
      },
    }

    Transforms.setNodes(editor, marks, split)

    assert.strictEqual(reads, 1)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'a' }, { text: 'b', bold: true }, { text: 'c' }] },
    ])
  })

  it('applies inherited enumerable marks to split text', () => {
    const editor = middle()
    const marks = Object.create({ bold: true })
    Transforms.setNodes(editor, marks, split)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'a' }, { text: 'b', bold: true }, { text: 'c' }] },
    ])
  })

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
