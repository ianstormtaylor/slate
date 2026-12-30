import assert from 'assert'
import { createEditor, Node, Point, Range, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

const createTestEditor = () => {
  const editor = withHistory(createEditor())
  editor.children = [
    { type: 'paragraph', children: [{ text: 'hello world' }] },
    { type: 'paragraph', children: [{ text: 'second' }] },
  ]
  return editor
}

const nextTick = () => Promise.resolve()

const caret = (offset: number, block = 0): Range => {
  const point: Point = { path: [block, 0], offset }
  return { anchor: point, focus: point }
}

const selectFirst = (editor: HistoryEditor, length: number) =>
  Transforms.select(editor, {
    anchor: caret(0).anchor,
    focus: caret(length).focus,
  })

describe('merging forward deletions', () => {
  it('undoes a run of backward deletions in one step', async () => {
    const editor = createTestEditor()
    Transforms.select(editor, caret(5))
    for (let i = 0; i < 3; i++) {
      editor.deleteBackward('character')
      await nextTick()
    }
    assert.strictEqual(Node.string(editor.children[0]), 'he world')

    editor.undo()
    assert.strictEqual(Node.string(editor.children[0]), 'hello world')
    assert.deepStrictEqual(editor.selection, caret(5))
  })

  it('undoes and redoes a run of forward deletions in one step', async () => {
    const editor = createTestEditor()
    Transforms.select(editor, caret(0))
    for (let i = 0; i < 5; i++) {
      editor.deleteForward('character')
      await nextTick()
    }
    assert.strictEqual(Node.string(editor.children[0]), ' world')

    editor.undo()
    assert.strictEqual(Node.string(editor.children[0]), 'hello world')
    assert.deepStrictEqual(editor.selection, caret(0))
    editor.redo()
    assert.strictEqual(Node.string(editor.children[0]), ' world')
    assert.deepStrictEqual(editor.selection, caret(0))
  })

  it('keeps typing over a selection apart from the deletions before it', async () => {
    const editor = createTestEditor()
    Transforms.select(editor, caret(0))
    editor.deleteForward('character')
    await nextTick()
    selectFirst(editor, 3)
    editor.insertText('N')
    await nextTick()

    editor.undo()
    assert.strictEqual(Node.string(editor.children[0]), 'ello world')
  })

  it('keeps typing over a backward selection apart from the deletions before it', async () => {
    const editor = createTestEditor()
    Transforms.select(editor, caret(0))
    editor.deleteForward('character')
    await nextTick()
    Transforms.select(editor, {
      anchor: caret(3).anchor,
      focus: caret(0).focus,
    })
    editor.insertText('N')
    await nextTick()

    editor.undo()
    assert.strictEqual(Node.string(editor.children[0]), 'ello world')
  })

  it('leaves the caret where it was deleting after undo and redo', async () => {
    const editor = createTestEditor()
    Transforms.select(editor, caret(3, 1))
    Transforms.delete(editor, { at: caret(0).anchor })
    await nextTick()
    Transforms.select(editor, caret(0))
    editor.deleteForward('character')
    await nextTick()

    while (editor.history.undos.length) editor.undo()
    while (editor.history.redos.length) editor.redo()
    assert.deepStrictEqual(editor.selection, caret(0))
  })

  it('keeps two deletions of the same selected range apart', async () => {
    const editor = createTestEditor()
    for (let i = 0; i < 2; i++) {
      selectFirst(editor, 3)
      editor.deleteFragment()
      await nextTick()
    }

    editor.undo()
    assert.strictEqual(Node.string(editor.children[0]), 'lo world')
  })
})
