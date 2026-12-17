import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const link = (url: string) => ({ url, children: [{ text: url }] })

describe('unwrapping part of an inline', () => {
  for (const backward of [false, true]) {
    it(`keeps the links on either side of the selection (backward: ${backward})`, () => {
      const editor = createEditor()
      editor.isInline = node => 'url' in node
      const children = [
        { text: '' },
        link('one'),
        { text: ' and ' },
        link('two'),
        { text: '' },
      ]
      editor.children = [{ children }]
      const start = Editor.end(editor, [0, 1])
      const end = Editor.start(editor, [0, 3])
      const range = backward
        ? { anchor: end, focus: start }
        : { anchor: start, focus: end }
      Transforms.select(editor, range)
      const count = editor.operations.length

      Transforms.unwrapNodes(editor, { match: n => 'url' in n, split: true })

      assert.deepStrictEqual(editor.children, [{ children }])
      assert.deepStrictEqual(editor.selection, range)
      assert.strictEqual(editor.operations.length, count)
    })
  }

  it('unwraps selected text without lifting the last leaf of the preceding link', () => {
    const editor = createEditor()
    editor.isInline = node => 'url' in node
    const first = {
      url: 'one',
      children: [{ text: 'o', bold: true }, { text: 'ne' }],
    }
    editor.children = [
      {
        children: [
          { text: '' },
          first,
          { text: ' and ' },
          link('two'),
          { text: '' },
        ],
      },
    ]
    const caret = Editor.start(editor, [])
    Transforms.select(editor, caret)
    Transforms.unwrapNodes(editor, {
      at: {
        anchor: Editor.end(editor, [0, 1]),
        focus: Editor.end(editor, [0, 3]),
      },
      match: n => 'url' in n,
      split: true,
    })

    assert.deepStrictEqual(editor.children, [
      { children: [{ text: '' }, first, { text: ' and two' }] },
    ])
    assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
  })
})
