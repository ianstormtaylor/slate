import assert from 'assert'
import { createEditor, Transforms } from 'slate'

it('finds a new caret position without visiting distant blocks', () => {
  let visits = 0
  const distant = {
    get children() {
      visits++
      return [{ text: 'distant' }]
    },
  }
  const editor = createEditor()
  editor.children = [
    distant,
    { children: [{ text: 'before' }] },
    { children: [{ text: 'removed' }] },
    { children: [{ text: 'after' }] },
    distant,
  ]
  Transforms.select(editor, { path: [2, 0], offset: 3 })
  visits = 0

  editor.apply({ type: 'remove_node', path: [2], node: editor.children[2] })

  const point = { path: [2, 0], offset: 0 }
  assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  assert.strictEqual(visits, 0)
})
