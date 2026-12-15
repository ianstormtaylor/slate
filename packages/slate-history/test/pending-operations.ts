import assert from 'assert'
import { createEditor, Editor, Node, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

describe('merging operations before a flush', () => {
  for (const explicit of [false, true]) {
    it(
      'avoids scanning the pending prefix' +
        (explicit ? ' with merging disabled' : ''),
      () => {
        const editor = withHistory(createEditor())
        editor.children = [{ type: 'paragraph', children: [{ text: '' }] }]
        let reads = 0
        editor.operations = new Proxy(editor.operations, {
          get(target, key, receiver) {
            if (typeof key === 'string' && /^\d+$/.test(key)) reads++
            return Reflect.get(target, key, receiver)
          },
        })

        const size = 256
        const insert = () => {
          for (let i = 0; i < size; i++) {
            editor.apply({
              type: 'insert_text',
              path: [0, 0],
              offset: 0,
              text: 'x',
            })
          }
          // The last saved operation can precede an unsaved selection change.
          Transforms.select(editor, { path: [0, 0], offset: 0 })
          editor.apply({
            type: 'insert_text',
            path: [0, 0],
            offset: 0,
            text: 'y',
          })
        }
        Editor.withoutNormalizing(editor, () => {
          if (explicit) HistoryEditor.withoutMerging(editor, insert)
          else insert()
        })

        assert.strictEqual(editor.history.undos.length, 1)
        assert.ok(reads < size * 2, 'pending operation reads: ' + reads)
        editor.undo()
        assert.strictEqual(Node.string(editor), '')
        editor.redo()
        assert.strictEqual(Node.string(editor), 'y' + 'x'.repeat(size))
      }
    )
  }
})
