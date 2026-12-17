import assert from 'assert'
import { createEditor, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const paragraph = (text: string) => ({ children: [{ text }] })
const token = (text: string) => ({ type: 'token', ...paragraph(text) })

describe('deleting inside a void with voids enabled', () => {
  for (const reverse of [false, true]) {
    it(`deletes one character at the caret (reverse: ${reverse})`, () => {
      const editor = withHistory(createEditor())
      editor.isVoid = node => 'type' in node && node.type === 'token'
      const original = [paragraph('left'), token('abcd'), paragraph('right')]
      editor.children = original
      Transforms.select(editor, { path: [1, 0], offset: 2 })

      Transforms.delete(editor, { voids: true, reverse })

      assert.deepStrictEqual(editor.children, [
        paragraph('left'),
        token(reverse ? 'acd' : 'abd'),
        paragraph('right'),
      ])
      const point = { path: [1, 0], offset: reverse ? 1 : 2 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
      editor.undo()
      assert.deepStrictEqual(editor.children, original)
    })
  }

  it('deletes a word at an explicit point without moving the caret', () => {
    const editor = createEditor()
    editor.isVoid = node => 'type' in node && node.type === 'token'
    editor.children = [paragraph('left'), token('one two'), paragraph('right')]
    const caret = { path: [0, 0], offset: 1 }
    Transforms.select(editor, caret)

    Transforms.delete(editor, {
      at: { path: [1, 0], offset: 0 },
      unit: 'word',
      voids: true,
    })

    assert.deepStrictEqual(editor.children, [
      paragraph('left'),
      token(' two'),
      paragraph('right'),
    ])
    assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
  })
})
