import assert from 'assert'
import { createEditor, Descendant, Editor, Node, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

const createTestEditor = (children: Descendant[]) => {
  const editor = withHistory(createEditor())
  editor.children = structuredClone(children)
  return editor
}

describe('rebase', () => {
  it('rebases a 10,000-operation batch across consecutive unsaved changes', () => {
    const editor = createTestEditor([{ children: [{ text: 'anchor' }] }])
    const insertedNodes: Descendant[] = Array.from(
      { length: 10_000 },
      (_, index) => ({ children: [{ text: `node-${index}` }] })
    )

    HistoryEditor.withNewBatch(editor, () => {
      Editor.withoutNormalizing(editor, () => {
        for (let i = 0; i < insertedNodes.length; i++) {
          editor.apply({
            type: 'insert_node',
            path: [i + 1],
            node: insertedNodes[i],
          })
        }
      })
    })

    assert.strictEqual(editor.history.undos.length, 1)
    assert.strictEqual(editor.history.undos[0].operations.length, 10_000)

    for (let step = 0; step < 5; step++) {
      HistoryEditor.withoutSaving(editor, () => {
        editor.apply({
          type: 'insert_text',
          path: [0, 0],
          offset: 6 + step,
          text: String(step),
        })
      })
    }

    assert.strictEqual(editor.children.length, 10_001)
    assert.strictEqual(Node.string(editor.children[0]), 'anchor01234')
    assert.strictEqual(Node.string(editor.children[10_000]), 'node-9999')

    editor.undo()
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'anchor01234' }] },
    ])

    editor.redo()
    assert.strictEqual(editor.children.length, 10_001)
    assert.strictEqual(Node.string(editor.children[0]), 'anchor01234')
    assert.strictEqual(Node.string(editor.children[10_000]), 'node-9999')
  }).timeout(60_000)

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
  })
})
