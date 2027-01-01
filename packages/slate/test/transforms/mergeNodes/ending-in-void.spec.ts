import assert from 'assert'
import { createEditor, Editor, Element, Transforms } from 'slate'

const mention = { type: 'mention', children: [{ text: '' }] } as any
const image = { type: 'image', children: [{ text: '' }] } as any
const block = (...children: any[]) => ({ children }) as Element

const createVoidEditor = (children: Element[]) => {
  const editor = createEditor()
  editor.isInline = element => 'type' in element && element.type === 'mention'
  editor.isVoid = element => 'type' in element
  editor.children = children
  return editor
}

for (const backward of [false, true]) {
  const select = (editor: Editor, path: number[], offset: number) => {
    const [[, voidPath]] = Editor.nodes(editor, {
      at: [],
      match: n => 'type' in n,
      reverse: true,
    })
    const start = { path, offset }
    const end = Editor.start(editor, voidPath)
    Transforms.select(editor, {
      anchor: backward ? end : start,
      focus: backward ? start : end,
    })
  }

  describe(`mergeNodes at a selection that ends in a void, backward=${backward}`, () => {
    it('keeps an empty block when every node is removed', () => {
      const editor = createVoidEditor([image, image])
      select(editor, [0, 0], 0)
      Transforms.mergeNodes(editor)
      assert.deepStrictEqual(editor.children, [block({ text: '' })])
      const point = { path: [0, 0], offset: 0 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
      assert.strictEqual(Editor.pointRefs(editor).size, 0)
    })

    it('leaves the blocks around a removed block void apart', () => {
      const editor = createVoidEditor([
        block({ text: 'one' }),
        image,
        block({ text: 'two' }),
      ])
      select(editor, [0, 0], 1)
      Transforms.mergeNodes(editor)
      assert.deepStrictEqual(editor.children, [
        block({ text: 'o' }),
        block({ text: 'two' }),
      ])
      const point = { path: [0, 0], offset: 1 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })

    it('leaves the blocks around a block void in a container apart', () => {
      const editor = createVoidEditor([
        block(block({ text: 'one' }), image, block({ text: 'two' })),
      ])
      select(editor, [0, 0, 0], 1)
      Transforms.mergeNodes(editor)
      assert.deepStrictEqual(editor.children, [
        block(block({ text: 'o' }), block({ text: 'two' })),
      ])
    })

    it('merges the text after a removed inline void', () => {
      const editor = createVoidEditor([
        block({ text: 'one' }),
        block({ text: 'two' }, mention, { text: 'end' }),
      ])
      select(editor, [1, 0], 1)
      Transforms.mergeNodes(editor)
      assert.deepStrictEqual(editor.children, [block({ text: 'onetend' })])
      const point = { path: [0, 0], offset: 4 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })

    it('leaves the next block apart when no text follows an inline void', () => {
      const editor = createVoidEditor([
        block({ text: 'one' }),
        block({ text: 'two' }, mention),
        block({ text: 'next' }),
      ])
      select(editor, [1, 0], 1)
      Transforms.mergeNodes(editor)
      assert.deepStrictEqual(editor.children, [
        block({ text: 'one' }),
        block({ text: 't' }),
        block({ text: 'next' }),
      ])
      const point = { path: [1, 0], offset: 1 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })
  })
}

it('mergeNodes at an explicit range leaves an editor without children', () => {
  const editor = createVoidEditor([image, image])
  Transforms.mergeNodes(editor, { at: Editor.range(editor, []) })
  assert.deepStrictEqual(editor.children, [])
})

it('mergeNodes keeps the remaining text inside a block void with voids enabled', () => {
  const editor = createVoidEditor([image, block({ text: 'abc' })])
  const point = { path: [0, 0], offset: 0 }
  Transforms.select(editor, {
    anchor: point,
    focus: { path: [1, 0], offset: 1 },
  })

  Transforms.mergeNodes(editor, { voids: true })

  assert.deepStrictEqual(editor.children, [
    { ...image, children: [{ text: 'bc' }] },
  ])
  assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
})

describe('mergeNodes across an inline void edge with voids enabled', () => {
  const pointInVoid = { path: [0, 1, 0], offset: 0 }

  it('preserves the void when a selection starts at its empty text child', () => {
    const editor = createVoidEditor([
      block({ text: 'ab' }, mention, { text: 'cd' }),
    ])
    Transforms.select(editor, {
      anchor: pointInVoid,
      focus: { path: [0, 2], offset: 1 },
    })

    Transforms.mergeNodes(editor, { voids: true })

    assert.deepStrictEqual(editor.children, [
      block({ text: 'ab' }, mention, { text: 'd' }),
    ])
    const point = { path: [0, 2], offset: 0 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('preserves the void and caret when a selection ends at its empty text child', () => {
    const editor = createVoidEditor([
      block({ text: 'ab' }, mention, { text: 'cd' }),
    ])
    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 1 },
      focus: pointInVoid,
    })

    Transforms.mergeNodes(editor, { voids: true })

    assert.deepStrictEqual(editor.children, [
      block({ text: 'a' }, mention, { text: 'cd' }),
    ])
    assert.deepStrictEqual(editor.selection, {
      anchor: pointInVoid,
      focus: pointInVoid,
    })
  })
})
