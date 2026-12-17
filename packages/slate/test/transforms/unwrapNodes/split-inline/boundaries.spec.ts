import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const link = (url: string) => ({ url, children: [{ text: url }] })

describe('unwrapping part of an inline', () => {
  for (const offset of [1, 3]) {
    it(`unwraps a link with a caret at offset ${offset}`, () => {
      const editor = createEditor()
      editor.isInline = node => 'url' in node
      editor.children = [
        { children: [{ text: 'a' }, link('bcd'), { text: 'e' }] },
      ]
      Transforms.select(editor, { path: [0, 1, 0], offset })

      Transforms.unwrapNodes(editor, { match: n => 'url' in n, split: true })

      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'abcde' }] },
      ])
    })
  }

  it('unwraps an empty link inside a selection', () => {
    const editor = createEditor()
    editor.isInline = node => 'url' in node
    editor.children = [{ children: [{ text: 'ab' }, link(''), { text: 'cd' }] }]
    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 1 },
      focus: { path: [0, 2], offset: 1 },
    })

    Transforms.unwrapNodes(editor, { match: n => 'url' in n, split: true })

    assert.deepStrictEqual(editor.children, [{ children: [{ text: 'abcd' }] }])
  })

  it('still lifts a block when the selection ends at its start', () => {
    const editor = createEditor()
    const paragraph = (text: string) => ({ children: [{ text }] })
    const list = { type: 'list', children: [paragraph('cd'), paragraph('ef')] }
    editor.children = [paragraph('ab'), list]
    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 1 },
      focus: Editor.start(editor, [1, 0]),
    })

    Transforms.unwrapNodes(editor, {
      match: n => 'type' in n && n.type === 'list',
      split: true,
    })

    assert.deepStrictEqual(editor.children, [
      paragraph('ab'),
      paragraph('cd'),
      { type: 'list', children: [paragraph('ef')] },
    ])
  })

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
