import assert from 'assert'
import { createEditor, Editor, Range, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

const flush = () => Promise.resolve()

const withChildren = (children: any[]) => {
  const editor = withHistory(createEditor())
  editor.children = children
  return editor
}

const boldAndPlain = () =>
  withChildren([{ children: [{ text: 'one', bold: true }, { text: 'two' }] }])

const caret = (path: number[], offset: number) => ({
  anchor: { path, offset },
  focus: { path, offset },
})

describe('selection after redo', () => {
  for (const isBackward of [false, true]) {
    it(`stays collapsed after breaking over a ${
      isBackward ? 'backward' : 'forward'
    } selection`, () => {
      const editor = boldAndPlain()
      const start = { path: [0, 0], offset: 0 }
      const end = { path: [0, 1], offset: 0 }
      Transforms.select(
        editor,
        isBackward
          ? { anchor: end, focus: start }
          : { anchor: start, focus: end }
      )
      editor.insertBreak()
      const { children, selection } = editor
      assert.ok(selection && Range.isCollapsed(selection))

      editor.undo()
      editor.redo()
      assert.deepStrictEqual(editor.children, children)
      assert.deepStrictEqual(editor.selection, selection)
    })
  }

  it('restores a selection that is set together with the edit', () => {
    const editor = boldAndPlain()
    Transforms.select(editor, Editor.end(editor, []))
    editor.insertText('!')
    Transforms.select(editor, Editor.start(editor, []))
    editor.undo()
    editor.redo()
    assert.deepStrictEqual(editor.selection, caret([0, 0], 0))
  })

  it('does not replay cursor moves made after the edit', async () => {
    const editor = boldAndPlain()
    Transforms.select(editor, Editor.end(editor, []))
    editor.insertText('!')
    await flush()
    Transforms.select(editor, Editor.start(editor, []))
    editor.undo()
    editor.redo()
    assert.deepStrictEqual(editor.selection, caret([0, 1], 4))
  })

  for (const isUndone of [false, true]) {
    it(`follows an unsaved change made ${
      isUndone ? 'after' : 'before'
    } the undo`, () => {
      const editor = boldAndPlain()
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 3 },
        focus: { path: [0, 1], offset: 1 },
      })
      editor.deleteFragment()
      const { selection } = editor
      assert.ok(selection && Range.isCollapsed(selection))

      const insertRemote = () =>
        HistoryEditor.withoutSaving(editor, () =>
          editor.apply({
            type: 'insert_node',
            path: [0],
            node: { children: [{ text: 'remote' }] },
          })
        )
      if (isUndone) {
        editor.undo()
        insertRemote()
      } else {
        insertRemote()
        editor.undo()
      }
      editor.redo()
      const { path, offset } = selection.anchor
      assert.deepStrictEqual(
        editor.selection,
        caret([1, ...path.slice(1)], offset)
      )
    })
  }
})
