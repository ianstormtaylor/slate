import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const paragraph = (text: string) => ({ children: [{ text }] })
const token = (text: string) => ({ type: 'token', ...paragraph(text) })

describe('point deletion with voids enabled', () => {
  for (const reverse of [false, true]) {
    it(`merges across a block void boundary (reverse: ${reverse})`, () => {
      const editor = withHistory(createEditor())
      editor.isVoid = node => 'type' in node && node.type === 'token'
      const original = [paragraph('left'), token('abcd'), paragraph('right')]
      editor.children = original
      const point = reverse
        ? Editor.start(editor, [2])
        : Editor.end(editor, [0])
      Transforms.select(editor, point)

      Transforms.delete(editor, { voids: true, reverse })

      assert.deepStrictEqual(
        editor.children,
        reverse
          ? [paragraph('left'), token('abcdright')]
          : [paragraph('leftabcd'), paragraph('right')]
      )
      editor.undo()
      assert.deepStrictEqual(editor.children, original)

      Transforms.delete(editor, { reverse })
      assert.deepStrictEqual(editor.children, [
        paragraph('left'),
        paragraph('right'),
      ])
    })

    it(`deletes one character in a read-only inline (reverse: ${reverse})`, () => {
      const editor = createEditor()
      editor.isInline = editor.isElementReadOnly = node =>
        'type' in node && node.type === 'tag'
      const line = (text: string) => ({
        children: [
          { text: 'a' },
          { type: 'tag', ...paragraph(text) },
          { text: 'b' },
        ],
      })
      editor.children = [line('xyz')]
      Transforms.select(
        editor,
        reverse ? Editor.start(editor, [0, 2]) : { path: [0, 1, 0], offset: 1 }
      )

      Transforms.delete(editor, { voids: true, reverse })

      assert.deepStrictEqual(editor.children, [line(reverse ? 'xy' : 'xz')])
    })
  }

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

  it('counts a block void as a single step by default', () => {
    const editor = createEditor()
    editor.isVoid = node => 'type' in node && node.type === 'token'
    editor.children = [paragraph('left'), token('abcd'), paragraph('right')]
    Transforms.select(editor, Editor.start(editor, [2]))

    Transforms.delete(editor, { reverse: true, distance: 2 })

    assert.deepStrictEqual(editor.children, [paragraph('leftright')])
  })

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
