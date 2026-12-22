import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

for (const nested of [false, true]) {
  for (const isolated of [false, true]) {
    it(`deletes a hanging whole top-level block with nested=${nested}, isolated=${isolated}`, () => {
      const editor = createEditor()
      const blocks = ['one', 'two', 'three'].map(text => ({
        children: [{ text }],
      }))
      editor.children = nested ? [{ children: blocks }] : blocks
      editor.isIsolated = () => isolated
      const prefix = nested ? [0] : []
      Transforms.select(editor, {
        anchor: { path: [...prefix, 1, 0], offset: 0 },
        focus: { path: [...prefix, 2, 0], offset: 0 },
      })
      Editor.deleteFragment(editor, { direction: 'backward' })
      const expected =
        isolated || nested ? ['one', '', 'three'] : ['one', 'three']
      assert.deepStrictEqual(
        expected.map((_, index) => Editor.string(editor, [...prefix, index])),
        expected
      )
      assert.strictEqual(Editor.pathRefs(editor).size, 0)
    })
  }
}

it('deletes a trailing void block when the whole document is selected', () => {
  const editor = createEditor()
  editor.isVoid = element => 'type' in element && element.type === 'image'
  editor.children = [
    { children: [{ text: 'one' }] },
    { type: 'image', children: [{ text: '' }] } as any,
  ]
  Transforms.select(editor, {
    anchor: Editor.start(editor, []),
    focus: Editor.end(editor, []),
  })
  Editor.deleteFragment(editor)
  assert.deepStrictEqual(editor.children, [{ children: [{ text: '' }] }])
})

for (const inline of [false, true]) {
  for (const backward of [false, true]) {
    it(`deletes everything up to a void at the end of the selection with inline=${inline}, backward=${backward}`, () => {
      const editor = createEditor()
      const image = { type: 'image', children: [{ text: '' }] } as any
      editor.isVoid = element => 'type' in element && element.type === 'image'
      editor.isInline = element => inline && editor.isVoid(element)
      editor.children = [
        { children: [{ text: 'one' }] },
        ...(inline
          ? [{ children: [{ text: 'two' }, image, { text: 'three' }] }]
          : [
              { children: [{ text: 'two' }] },
              image,
              { children: [{ text: 'three' }] },
            ]),
      ]
      const start = Editor.start(editor, [0])
      const end = Editor.start(editor, inline ? [1, 1] : [2])
      Transforms.select(editor, {
        anchor: backward ? end : start,
        focus: backward ? start : end,
      })
      Editor.deleteFragment(editor)
      assert.deepStrictEqual(
        editor.children,
        (inline ? ['three'] : ['', 'three']).map(text => ({
          children: [{ text }],
        }))
      )
      assert.deepStrictEqual(editor.selection, { anchor: start, focus: start })
    })
  }
}
