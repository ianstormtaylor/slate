import assert from 'assert'
import { createEditor, Descendant, Editor, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

const boom = () => {
  throw new Error('boom')
}

const createTestEditor = (children: Descendant[]) => {
  const editor = withHistory(createEditor())
  editor.isInline = element => element.inline === true
  editor.isVoid = element => element.void === true
  editor.children = children
  return editor
}

const undoAll = (editor: HistoryEditor) => {
  while (editor.history.undos.length) {
    editor.undo()
  }
}

describe('HistoryEditor', () => {
  describe('isHistoryEditor', () => {
    for (const absent of [null, undefined]) {
      it(`returns false for an absent editor (${absent})`, () => {
        assert.strictEqual(HistoryEditor.isHistoryEditor(absent), false)
      })
    }

    it('distinguishes plain editors from history-enabled editors', () => {
      const editor = createEditor()
      assert.strictEqual(HistoryEditor.isHistoryEditor(editor), false)
      assert.strictEqual(
        HistoryEditor.isHistoryEditor(withHistory(editor)),
        true
      )
    })
  })

  describe('rejected operations', () => {
    const rejectInsert = (editor: HistoryEditor) => {
      assert.throws(
        () =>
          Transforms.insertNodes(
            editor,
            { children: [{ text: 'x' }] },
            { at: [3] }
          ),
        /past the end/
      )
    }

    it('preserves the redo stack after an out-of-bounds insert', () => {
      const editor = createTestEditor([{ children: [{ text: 'a' }] }])
      Transforms.insertText(editor, 'b', { at: Editor.end(editor, []) })
      editor.undo()
      rejectInsert(editor)
      assert.strictEqual(editor.history.undos.length, 0)
      editor.redo()
      assert.strictEqual(Editor.string(editor, []), 'ab')
    })

    it('removes only the rejected operation from a merged batch', () => {
      const editor = createTestEditor([{ children: [{ text: 'a' }] }])
      Transforms.insertText(editor, 'b', { at: Editor.end(editor, []) })
      rejectInsert(editor)
      assert.strictEqual(editor.history.undos[0].operations.length, 1)
      editor.undo()
      editor.redo()
      assert.strictEqual(Editor.string(editor, []), 'ab')
    })

    it('keeps the next edit separate after a rejected insert', () => {
      const editor = createTestEditor([{ children: [{ text: 'a' }] }])
      Transforms.insertText(editor, 'b', { at: Editor.end(editor, []) })
      rejectInsert(editor)

      HistoryEditor.withoutMerging(editor, () => {
        Transforms.insertText(editor, 'z', { at: Editor.start(editor, []) })
      })

      assert.strictEqual(editor.history.undos.length, 2)
      editor.undo()
      assert.strictEqual(Editor.string(editor, []), 'ab')
      editor.undo()
      assert.strictEqual(Editor.string(editor, []), 'a')
    })

    for (const mode of ['skips', 'redirects']) {
      it(`keeps both undo batches when writeHistory ${mode} the rejected insert`, () => {
        const editor = createTestEditor([{ children: [{ text: 'a' }] }])
        HistoryEditor.withoutMerging(editor, () => {
          Transforms.insertText(editor, 'b', { at: Editor.end(editor, []) })
          Transforms.insertText(editor, 'c', { at: Editor.end(editor, []) })
        })
        const writeHistory = editor.writeHistory
        const redirected: typeof editor.history.undos = []
        editor.writeHistory = (_, batch) => {
          if (mode === 'redirects') redirected.push(batch)
        }
        HistoryEditor.withNewBatch(editor, () => rejectInsert(editor))
        editor.writeHistory = writeHistory

        assert.strictEqual(redirected.length, mode === 'redirects' ? 1 : 0)
        assert.strictEqual(editor.history.undos.length, 2)
        editor.undo()
        assert.strictEqual(Editor.string(editor, []), 'ab')
        editor.undo()
        assert.strictEqual(Editor.string(editor, []), 'a')
      })
    }

    it('preserves the oldest batch and a pending split at the history limit', () => {
      const editor = createTestEditor([{ children: [{ text: '' }] }])
      HistoryEditor.withoutMerging(editor, () => {
        for (let i = 0; i < 100; i++) {
          Transforms.insertText(editor, 'a', { at: Editor.end(editor, []) })
        }
      })
      const before = editor.history.undos.slice()
      HistoryEditor.withNewBatch(editor, () => {
        rejectInsert(editor)
        assert.strictEqual(HistoryEditor.isSplittingOnce(editor), true)
      })
      assert.deepStrictEqual(editor.history.undos, before)
    })

    it('keeps an applied operation if normalization throws afterwards', () => {
      const editor = createTestEditor([{ children: [{ text: 'a' }] }])
      const normalize = editor.normalizeNode
      editor.normalizeNode = boom
      assert.throws(
        () =>
          editor.apply({
            type: 'insert_text',
            path: [0, 0],
            offset: 1,
            text: 'b',
          }),
        /boom/
      )
      editor.normalizeNode = normalize
      assert.strictEqual(Editor.string(editor, []), 'ab')
      editor.undo()
      assert.strictEqual(Editor.string(editor, []), 'a')
    })
  })

  describe('withMerging', () => {
    it('restores the merging flag when fn throws', () => {
      const editor = withHistory(createEditor())
      assert.throws(() => HistoryEditor.withMerging(editor, boom), /boom/)
      assert.strictEqual(HistoryEditor.isMerging(editor), undefined)
    })
  })

  describe('withNewBatch', () => {
    it('restores the merging and splitting flags when fn throws', () => {
      const editor = withHistory(createEditor())
      assert.throws(() => HistoryEditor.withNewBatch(editor, boom), /boom/)
      assert.strictEqual(HistoryEditor.isMerging(editor), undefined)
      assert.strictEqual(HistoryEditor.isSplittingOnce(editor), undefined)
    })
  })

  describe('withoutMerging', () => {
    it('restores the merging flag when fn throws', () => {
      const editor = withHistory(createEditor())
      assert.throws(() => HistoryEditor.withoutMerging(editor, boom), /boom/)
      assert.strictEqual(HistoryEditor.isMerging(editor), undefined)
    })

    it('keeps each transform separate and adjacent typing unmerged', () => {
      const editor = createTestEditor([{ children: [{ text: '' }] }])
      Transforms.select(editor, Editor.start(editor, []))

      HistoryEditor.withoutMerging(editor, () => {
        Transforms.insertText(editor, 'a')
        Transforms.insertText(editor, 'b')
      })

      assert.strictEqual(editor.history.undos.length, 2)
      editor.undo()
      assert.deepEqual(editor.children, [{ children: [{ text: 'a' }] }])
    })

    it('keeps normalization in the same undo step as its transform', () => {
      const editor = createTestEditor([{ children: [{ text: 'a' }] }])
      const point = { path: [0, 0], offset: 0 }

      HistoryEditor.withoutMerging(editor, () => {
        Transforms.wrapNodes(
          editor,
          { inline: true, children: [] },
          { at: { anchor: point, focus: point }, split: true, voids: true }
        )
      })

      assert.strictEqual(editor.history.undos.length, 1)
      undoAll(editor)
      assert.deepEqual(editor.children, [{ children: [{ text: 'a' }] }])
    })

    it('restores a valid selection when undoing a merge into a void', () => {
      const children: Descendant[] = [
        { children: [{ text: 'a' }] },
        { void: true, children: [{ text: '' }] },
      ]
      const selection = {
        anchor: { path: [1, 0], offset: 0 },
        focus: { path: [0, 0], offset: 0 },
      }
      const editor = createTestEditor(structuredClone(children))
      editor.selection = selection

      HistoryEditor.withoutMerging(editor, () => {
        Transforms.delete(editor, {
          at: { path: [1, 0], offset: 0 },
          reverse: true,
          unit: 'character',
          distance: 1,
          voids: true,
        })
      })
      undoAll(editor)

      assert.deepEqual(editor.children, children)
      assert.deepEqual(editor.selection, selection)
    })

    it('splits steps at the end of an outer normalization scope', () => {
      const editor = createTestEditor([{ children: [{ text: '' }] }])
      Transforms.select(editor, Editor.start(editor, []))

      HistoryEditor.withoutMerging(editor, () => {
        Editor.withoutNormalizing(editor, () => {
          Transforms.insertText(editor, 'a')
          Transforms.insertNodes(editor, {
            inline: true,
            children: [{ text: 'x' }],
          })
        })
        Transforms.insertText(editor, 'b', { at: Editor.end(editor, []) })
      })

      assert.strictEqual(editor.history.undos.length, 2)
      undoAll(editor)
      assert.deepEqual(editor.children, [{ children: [{ text: '' }] }])
    })
  })

  describe('withoutSaving', () => {
    it('restores the saving flag when fn throws', () => {
      const editor = withHistory(createEditor())
      assert.throws(() => HistoryEditor.withoutSaving(editor, boom), /boom/)
      assert.strictEqual(HistoryEditor.isSaving(editor), undefined)
    })
  })
})
