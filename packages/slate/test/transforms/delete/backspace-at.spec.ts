import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })

describe('backspace at an explicit location', () => {
  for (const [text, expected] of [
    ['กิ', 'ก'],
    ['कि', 'क'],
    ['কো', 'ক'],
  ]) {
    it(`keeps the remaining part of ${text} out of an unrelated selection`, () => {
      const editor = createEditor()
      editor.children = [block(text), block('dog')]
      const selection = {
        anchor: Editor.end(editor, [1]),
        focus: { path: [1, 0], offset: 1 },
      }
      Transforms.select(editor, selection)
      const at = Editor.range(editor, Editor.end(editor, [0]))

      Transforms.delete(editor, { at, reverse: true, unit: 'character' })

      assert.deepStrictEqual(editor.children, [block(expected), block('dog')])
      assert.deepStrictEqual(editor.selection, selection)
      assert.strictEqual(Editor.pointRefs(editor).size, 0)
    })
  }

  it('restores the prefix in the original leaf without a selection', () => {
    const editor = createEditor()
    editor.children = [block('พี่'), block('end')]
    const at = Editor.range(editor, Editor.end(editor, [0]))

    Transforms.delete(editor, { at, reverse: true, distance: 2 })

    assert.deepStrictEqual(editor.children, [block('พ'), block('end')])
    assert.strictEqual(editor.selection, null)
  })

  it('treats a point like a collapsed range inside marked text', () => {
    const editor = createEditor()
    editor.children = [
      { children: [{ text: 'กิ!', bold: true }] },
      block('end'),
    ]
    const caret = Editor.start(editor, [1])
    Transforms.select(editor, caret)

    Transforms.delete(editor, {
      at: { path: [0, 0], offset: 2 },
      reverse: true,
    })

    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'ก!', bold: true }] },
      block('end'),
    ])
    assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
  })
})
