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

describe('when every node in the editor is a selected void', () => {
  const image = () => ({ type: 'image', children: [{ text: '' }] }) as any

  const createVoidEditor = (backward = false) => {
    const editor = createEditor()
    editor.isVoid = element => 'type' in element && element.type === 'image'
    editor.children = [image(), image()]
    const start = Editor.start(editor, [])
    const end = Editor.end(editor, [])
    Transforms.select(editor, {
      anchor: backward ? end : start,
      focus: backward ? start : end,
    })
    return editor
  }

  const cursor = (offset: number) => {
    const point = { path: [0, 0], offset }
    return { anchor: point, focus: point }
  }

  for (const [name, run] of [
    ['deleteFragment', (editor: Editor) => Editor.deleteFragment(editor)],
    ['insertBreak', (editor: Editor) => Editor.insertBreak(editor)],
    ['insertSoftBreak', (editor: Editor) => Editor.insertSoftBreak(editor)],
  ] as const) {
    for (const backward of [false, true]) {
      it(`${name} leaves an empty block with backward=${backward}`, () => {
        const editor = createVoidEditor(backward)
        run(editor)
        assert.deepStrictEqual(editor.children, [{ children: [{ text: '' }] }])
        assert.deepStrictEqual(editor.selection, cursor(0))
      })
    }
  }

  for (const [name, run] of [
    ['deleteFragment', (editor: Editor) => Editor.deleteFragment(editor)],
    ['insertBreak', (editor: Editor) => Editor.insertBreak(editor)],
    ['mergeNodes', (editor: Editor) => Transforms.mergeNodes(editor)],
  ] as const) {
    it(`${name} moves the cursor into the parent they leave empty`, () => {
      const editor = createVoidEditor()
      editor.children = [{ children: [image(), image()] }]
      Transforms.select(editor, Editor.range(editor, []))
      run(editor)
      assert.deepStrictEqual(editor.children, [{ children: [{ text: '' }] }])
      assert.deepStrictEqual(editor.selection, cursor(0))
    })
  }

  for (const reverse of [false, true]) {
    it(`deleting the only one moves the cursor into its parent with reverse=${reverse}`, () => {
      const editor = createVoidEditor()
      editor.children = [{ children: [image()] }]
      Transforms.select(editor, Editor.start(editor, []))
      Transforms.delete(editor, { reverse })
      assert.deepStrictEqual(editor.children, [{ children: [{ text: '' }] }])
      assert.deepStrictEqual(editor.selection, cursor(0))
    })
  }

  it('deleting them moves the cursor into the first of two parents they leave empty', () => {
    const editor = createVoidEditor()
    editor.children = [{ children: [image()] }, { children: [image()] }]
    Transforms.select(editor, Editor.range(editor, []))
    Editor.deleteFragment(editor)
    assert.deepStrictEqual(editor.selection, cursor(0))
  })

  it('deleting them moves the cursor to a block after their parent', () => {
    const editor = createVoidEditor()
    const after = { children: [{ text: 'after' }] }
    editor.children = [{ children: [image(), image()] }, after]
    Transforms.select(editor, Editor.range(editor, [0]))
    Editor.deleteFragment(editor)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: '' }] },
      after,
    ])
    const point = { path: [1, 0], offset: 0 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('insertNodes replaces them', () => {
    const editor = createVoidEditor()
    Transforms.insertNodes(editor, { children: [{ text: 'new' }] })
    assert.deepStrictEqual(editor.children, [{ children: [{ text: 'new' }] }])
    assert.deepStrictEqual(editor.selection, cursor(3))
  })

  it('insertNodes replaces them inside their parent', () => {
    const editor = createVoidEditor()
    editor.children = [{ children: [image(), image()] }]
    const block = { children: [{ text: 'new' }] }
    Transforms.insertNodes(editor, block, { at: Editor.range(editor, []) })
    assert.deepStrictEqual(editor.children, [{ children: [block] }])
  })

  it('insertNodes puts text in a new block', () => {
    const editor = createVoidEditor()
    Transforms.insertNodes(editor, { text: 'new' })
    assert.deepStrictEqual(editor.children, [{ children: [{ text: 'new' }] }])
    assert.deepStrictEqual(editor.selection, cursor(3))
  })

  it('insertNodes puts text in the parent they leave empty', () => {
    const editor = createVoidEditor()
    editor.children = [{ children: [image(), image()] }]
    const at = Editor.range(editor, [])
    Transforms.insertNodes(editor, { text: 'new' }, { at })
    assert.deepStrictEqual(editor.children, [{ children: [{ text: 'new' }] }])
  })

  it('insertNodes replaces them before a block that is not selected', () => {
    const editor = createVoidEditor()
    const after = { children: [{ text: 'after' }] }
    editor.children = [image(), image(), after]
    const block = { children: [{ text: 'new' }] }
    Transforms.insertNodes(editor, block)
    assert.deepStrictEqual(editor.children, [block, after])
    assert.deepStrictEqual(editor.selection, cursor(3))
  })

  it('an explicit range is removed without adding a block', () => {
    const editor = createVoidEditor()
    Transforms.delete(editor, { at: Editor.range(editor, []) })
    assert.deepStrictEqual(editor.children, [])
  })

  it('splitNodes removes an explicit range without adding a block', () => {
    const editor = createVoidEditor()
    Transforms.splitNodes(editor, { at: Editor.range(editor, []) })
    assert.deepStrictEqual(editor.children, [])
  })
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
