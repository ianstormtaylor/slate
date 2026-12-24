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

it('finds a new caret position in a sibling that is the same object', () => {
  const list = {
    type: 'ul',
    children: [{ type: 'li', children: [{ text: 'one' }] }],
  }
  const editor = createEditor()
  editor.children = [list, list]
  Transforms.select(editor, { path: [1, 0, 0], offset: 0 })

  Transforms.removeNodes(editor, { at: [1, 0] })

  const point = { path: [0, 0, 0], offset: 3 }
  assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
})

it('finds a new caret position when the removed path is out of range', () => {
  const editor = createEditor()
  editor.children = [{ children: [{ text: 'one' }] }]
  const stale = { path: [3, 0], offset: 0 }
  editor.selection = { anchor: stale, focus: stale }

  editor.apply({
    type: 'remove_node',
    path: [3],
    node: { children: [{ text: '' }] },
  })

  const point = { path: [0, 0], offset: 3 }
  assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
})
