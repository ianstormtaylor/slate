import assert from 'assert'
import { createEditor, Editor, Range, Transforms } from 'slate'

describe('a range that ends at the start of an inline after an inline void', () => {
  const mention = { type: 'mention', children: [{ text: '' }] } as any
  const link = { type: 'link', children: [{ text: 'link' }] } as any
  const line = [{ text: 'one' }, mention, { text: '' }, link, { text: '' }]

  const createInlineEditor = (precedingBlock: boolean, backward: boolean) => {
    const editor = createEditor()
    editor.isInline = element => 'type' in element
    editor.isVoid = element => 'type' in element && element.type === 'mention'
    editor.children = [
      ...(precedingBlock ? [{ children: [{ text: 'zero' }] }] : []),
      { children: line },
    ]
    const start = Editor.start(editor, [])
    const end = Editor.start(editor, [precedingBlock ? 1 : 0, 3])
    Transforms.select(editor, {
      anchor: backward ? end : start,
      focus: backward ? start : end,
    })
    return editor
  }

  for (const precedingBlock of [false, true]) {
    for (const backward of [false, true]) {
      const options = `precedingBlock=${precedingBlock}, backward=${backward}`

      it(`keeps the void with ${options}`, () => {
        const editor = createInlineEditor(precedingBlock, backward)
        const range = Editor.unhangRange(editor, editor.selection!)
        assert.deepStrictEqual(Range.edges(range), [
          Editor.start(editor, []),
          { path: [precedingBlock ? 1 : 0, 2], offset: 0 },
        ])
        assert.strictEqual(Range.isBackward(range), backward)
      })

      it(`deletes the void with ${options}`, () => {
        const editor = createInlineEditor(precedingBlock, backward)
        Editor.deleteFragment(editor)
        assert.deepStrictEqual(editor.children, [
          { children: [{ text: '' }, link, { text: '' }] },
        ])
      })
    }
  }
})
