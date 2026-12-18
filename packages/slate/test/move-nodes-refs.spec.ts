import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

describe('moveNodes path refs', () => {
  for (const phase of ['match', 'apply']) {
    it(`releases only its own refs when ${phase} throws`, () => {
      const editor = createEditor()
      editor.children = ['a', 'b', 'c'].map(text => ({ children: [{ text }] }))
      const existing = Editor.pathRef(editor, [2])
      const error = new Error('Move rejected')
      if (phase === 'apply') {
        editor.apply = () => {
          throw error
        }
      }

      assert.throws(() => {
        Transforms.moveNodes(editor, {
          at: [],
          to: [2],
          mode: 'highest',
          match: (_, path) => {
            if (phase === 'match' && path[0] === 1) throw error
            return path.length === 1 && path[0] < 2
          },
        })
      }, error)

      assert.deepStrictEqual([...Editor.pathRefs(editor)], [existing])
      assert.deepStrictEqual(existing.unref(), [2])
    })
  }
})
