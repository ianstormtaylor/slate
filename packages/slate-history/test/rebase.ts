import assert from 'assert'
import {
  createEditor,
  Descendant,
  Editor,
  Node,
  Operation,
  Transforms,
} from 'slate'
import { HistoryEditor, withHistory } from '..'
import { transformOperations } from '../src/rebase'

const createTestEditor = (children: Descendant[]) => {
  const editor = withHistory(createEditor())
  editor.children = structuredClone(children)
  return editor
}

describe('rebase', () => {
  it('rebases a 10,000-operation batch across consecutive unsaved changes', () => {
    const editor = createTestEditor([
      { children: [{ text: 'anchor' }] },
      { children: [{ text: 'a'.repeat(10_000) }] },
    ])
    editor.history.undos.push({
      operations: Array.from(
        { length: 10_000 },
        (_, index): Operation => ({
          type: 'insert_text',
          path: [1, 0],
          offset: index,
          text: 'a',
        })
      ),
      selectionBefore: null,
    })

    assert.strictEqual(editor.history.undos.length, 1)
    assert.strictEqual(editor.history.undos[0].operations.length, 10_000)

    for (let step = 0; step < 5; step++) {
      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [1, 0],
          offset: step,
          text: String(step),
        })
      })
    }

    assert.strictEqual(editor.children.length, 2)
    assert.strictEqual(Node.string(editor.children[0]), 'anchor')
    assert.strictEqual(
      Node.string(editor.children[1]),
      `01234${'a'.repeat(10_000)}`
    )

    editor.undo()
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'anchor' }] },
      { children: [{ text: '01234' }] },
    ])

    editor.redo()
    assert.strictEqual(editor.children.length, 2)
    assert.strictEqual(Node.string(editor.children[0]), 'anchor')
    assert.strictEqual(
      Node.string(editor.children[1]),
      `01234${'a'.repeat(10_000)}`
    )
  })

  describe('empty batches', () => {
    it('keeps selection-only batches in redos and undos and transforms selectionBefore', () => {
      const editor = createTestEditor([{ children: [{ text: 'abcde' }] }])
      const collapsed = {
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 2 },
      }
      const expanded = {
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 4 },
      }

      editor.history.redos.push(
        { operations: [], selectionBefore: structuredClone(collapsed) },
        { operations: [], selectionBefore: null },
        { operations: [], selectionBefore: structuredClone(expanded) }
      )
      editor.history.undos.push(
        { operations: [], selectionBefore: structuredClone(collapsed) },
        { operations: [], selectionBefore: null },
        { operations: [], selectionBefore: structuredClone(expanded) }
      )

      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 2,
          text: 'XY',
        })
      })

      const transformedCollapsed = {
        anchor: { path: [0, 0], offset: 4 },
        focus: { path: [0, 0], offset: 4 },
      }
      const transformedExpanded = {
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 6 },
      }

      for (const batches of [editor.history.redos, editor.history.undos]) {
        assert.strictEqual(batches.length, 3)
        assert.deepStrictEqual(batches[0], {
          operations: [],
          selectionBefore: transformedCollapsed,
        })
        assert.deepStrictEqual(batches[1], {
          operations: [],
          selectionBefore: null,
        })
        assert.deepStrictEqual(batches[2], {
          operations: [],
          selectionBefore: transformedExpanded,
        })
      }
    })
  })

  describe('mixed operations', () => {
    it('rebases a mixed batch after unsaved changes', () => {
      const editor = createTestEditor([
        { children: [{ text: 'alpha' }] },
        { children: [{ text: 'beta' }] },
        { children: [{ text: 'gamma' }] },
      ])

      HistoryEditor.withNewBatch(editor, () => {
        Editor.withoutNormalizing(editor, () => {
          Transforms.insertText(editor, '!', {
            at: { path: [1, 0], offset: 4 },
          })
          Transforms.delete(editor, {
            at: {
              anchor: { path: [1, 0], offset: 1 },
              focus: { path: [1, 0], offset: 3 },
            },
          })
          Transforms.splitNodes(editor, { at: { path: [1, 0], offset: 1 } })
          Transforms.mergeNodes(editor, { at: [2] })
          Transforms.insertNodes(
            editor,
            { children: [{ text: 'delta' }] },
            { at: [3] }
          )
          Transforms.moveNodes(editor, { at: [3], to: [1] })
          Transforms.removeNodes(editor, { at: [3] })
        })
      })

      const savedSnapshot = structuredClone(editor.children)
      assert.deepStrictEqual(savedSnapshot, [
        { children: [{ text: 'alpha' }] },
        { children: [{ text: 'delta' }] },
        { children: [{ text: 'ba!' }] },
      ])

      HistoryEditor.withoutSaving(editor, () => {
        Editor.withoutNormalizing(editor, () => {
          Transforms.insertNodes(
            editor,
            { children: [{ text: 'head' }] },
            { at: [0] }
          )
          Transforms.insertText(editor, '-tail', {
            at: { path: [1, 0], offset: 5 },
          })
          Transforms.delete(editor, {
            at: {
              anchor: { path: [1, 0], offset: 0 },
              focus: { path: [1, 0], offset: 2 },
            },
          })
          Transforms.splitNodes(editor, { at: { path: [1, 0], offset: 3 } })
          Transforms.mergeNodes(editor, { at: [2] })
          Transforms.moveNodes(editor, { at: [0], to: [1] })
          Transforms.removeNodes(editor, { at: [1] })
        })
      })

      const afterUnsaved = structuredClone(editor.children)
      assert.deepStrictEqual(afterUnsaved[0], {
        children: [{ text: 'pha-tail' }],
      })
      assert.deepStrictEqual(afterUnsaved.slice(1), savedSnapshot.slice(1))

      editor.undo()
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'pha-tail' }] },
        { children: [{ text: 'beta' }] },
        { children: [{ text: 'gamma' }] },
      ])

      editor.redo()
      assert.deepStrictEqual(editor.children, afterUnsaved)
    })

    it('rebases remove_text operations that split around unsaved insertions', () => {
      const editor = createTestEditor([{ children: [{ text: 'abij' }] }])

      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 2,
          text: 'cdefgh',
        })
      })
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'abcdefghij' }] },
      ])

      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 5,
          text: 'XY',
        })
      })
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'abcdeXYfghij' }] },
      ])

      editor.undo()
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'abXYij' }] },
      ])

      editor.redo()
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'abcdeXYfghij' }] },
      ])
    })

    it('rebases unsaved inserts across split history batches without duplicating them', () => {
      const editor = createTestEditor([{ children: [{ text: '' }] }])

      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 0,
          text: 'ab',
        })
      })
      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 1,
          text: 'cd',
        })
      })
      assert.strictEqual(Node.string(editor.children[0]), 'acdb')

      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 2,
          text: 'X',
        })
      })
      assert.strictEqual(Node.string(editor.children[0]), 'acXdb')

      editor.undo()
      assert.strictEqual(Node.string(editor.children[0]), 'aXb')

      editor.undo()
      assert.strictEqual(Node.string(editor.children[0]), 'X')
    })

    it('preserves remaining unsaved operations when a history operation vanishes during rebase', () => {
      const editor = createTestEditor([{ children: [{ text: '' }] }])

      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 0,
          text: 'aQXcd',
        })
      })
      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 1,
          text: 'b',
        })
      })
      HistoryEditor.withNewBatch(editor, () => {
        editor.apply({
          type: 'remove_text',
          path: [0, 0],
          offset: 2,
          text: 'Q',
        })
      })

      assert.strictEqual(Node.string(editor.children[0]), 'abXcd')

      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'remove_text',
          path: [0, 0],
          offset: 0,
          text: 'abXcd',
        })
      })

      assert.strictEqual(Node.string(editor.children[0]), '')

      editor.undo()
      editor.undo()
      editor.undo()

      editor.redo()
      assert.strictEqual(Node.string(editor.children[0]), 'Q')

      editor.redo()
      assert.strictEqual(Node.string(editor.children[0]), '')
    })

    it('keeps trailing unsaved operations when a split operation finishes before them', () => {
      const result = transformOperations(
        [
          {
            type: 'remove_text',
            path: [0, 0],
            offset: 0,
            text: 'abcd',
          },
        ],
        [
          {
            type: 'insert_text',
            path: [0, 0],
            offset: 2,
            text: 'X',
          },
          {
            type: 'insert_text',
            path: [1, 0],
            offset: 0,
            text: 'Y',
          },
        ],
        'after'
      )

      assert.notStrictEqual(result, null)
      assert.deepStrictEqual(result![0], [
        {
          type: 'remove_text',
          path: [0, 0],
          offset: 0,
          text: 'ab',
        },
        {
          type: 'remove_text',
          path: [0, 0],
          offset: 1,
          text: 'cd',
        },
      ])
      assert.deepStrictEqual(result![1], [
        {
          type: 'insert_text',
          path: [0, 0],
          offset: 0,
          text: 'X',
        },
        {
          type: 'insert_text',
          path: [1, 0],
          offset: 0,
          text: 'Y',
        },
      ])
    })

    it('returns inputs unchanged when either operation list is empty', () => {
      const ops: Operation[] = [
        {
          type: 'insert_text',
          path: [0, 0],
          offset: 0,
          text: 'a',
        },
      ]

      assert.deepStrictEqual(transformOperations([], ops, 'after'), [[], ops])
      assert.deepStrictEqual(transformOperations(ops, [], 'after'), [ops, []])
    })
  })
})
