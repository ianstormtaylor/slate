import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })

describe('unhanging a backward selection', () => {
  it('moves only the anchor to the end of the selected block', () => {
    const editor = createEditor()
    editor.children = [block('one'), block('two'), block('three')]
    const range = {
      anchor: { ...Editor.start(editor, [2]), id: 'end' },
      focus: Editor.start(editor, [0]),
      color: 'red',
    }

    assert.deepStrictEqual(Editor.unhangRange(editor, range), {
      ...range,
      anchor: { path: [1, 0], offset: 3, id: 'end' },
    })
    assert.deepStrictEqual(range.anchor.path, [2, 0])
  })

  it('keeps the focus at the start when applying a mark', () => {
    const editor = createEditor()
    editor.children = [block('foo'), block('bar')]
    Transforms.select(editor, {
      anchor: Editor.start(editor, [1]),
      focus: Editor.start(editor, [0]),
    })

    Editor.addMark(editor, 'bold', true)

    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'foo', bold: true }] },
      block('bar'),
    ])
    assert.deepStrictEqual(editor.selection, {
      anchor: Editor.end(editor, [0]),
      focus: Editor.start(editor, [0]),
    })
    Transforms.move(editor, { edge: 'focus' })
    assert.strictEqual(Editor.string(editor, editor.selection!), 'oo')
  })
})
