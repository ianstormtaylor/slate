import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const block = (text: string) => ({ children: [{ text }] })

describe('backspace at an explicit location', () => {
  for (const [text, expected] of [
    ['กิ', 'ก'],
    ['कि', 'क'],
    ['কো', 'ক'],
    ['કિ', 'ક'],
    ['ಕಿ', 'ಕ'],
    ['ກິ', 'ກ'],
    ['කි', 'ක'],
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

  for (const [text, distance, expected] of [
    ['😀ก', 2, ''],
    ['กิ😀', 2, 'ก'],
    ['😀กิ😀', 3, '😀'],
    ['😀กิ', 5, ''],
  ] as const) {
    it(`deletes ${distance} code points backwards from the end of ${text}`, () => {
      const editor = withHistory(createEditor())
      editor.children = [block(text), block('dog')]
      const caret = Editor.start(editor, [1])
      Transforms.select(editor, caret)
      const at = Editor.end(editor, [0])

      Transforms.delete(editor, { at, reverse: true, distance })

      assert.deepStrictEqual(editor.children, [block(expected), block('dog')])
      assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
      editor.undo()
      assert.deepStrictEqual(editor.children, [block(text), block('dog')])
      editor.redo()
      assert.deepStrictEqual(editor.children, [block(expected), block('dog')])
    })
  }

  it('keeps the restored text outside the link where the deletion ends', () => {
    const editor = createEditor()
    editor.isInline = node => node.type === 'link'
    const link = { type: 'link', ...block('ก') }
    editor.children = [{ children: [{ text: 'กकกิक' }, link, { text: 'x' }] }]

    Transforms.delete(editor, {
      at: Editor.start(editor, [0, 1]),
      reverse: true,
      distance: 3,
    })

    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'กक' }, link, { text: 'x' }] },
    ])
  })

  it('restores the prefix inside a void when voids are enabled', () => {
    const editor = createEditor()
    editor.isVoid = node => node.type === 'image'
    editor.children = [{ type: 'image', ...block('พี่') }]

    Transforms.delete(editor, {
      at: Editor.end(editor, [0]),
      reverse: true,
      voids: true,
    })

    assert.deepStrictEqual(editor.children, [{ type: 'image', ...block('พี') }])
  })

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
