import assert from 'assert'
import { createEditor, Descendant, Point, Transforms } from 'slate'

const paragraph = (...children: Descendant[]) => ({ children })
const link = (text: string) => ({ url: 'url', children: [{ text }] })
const linked = (text: string) =>
  paragraph({ text: '' }, link(text), { text: '' })
const image = { image: true, children: [{ text: '' }] }
const linkedImage = {
  url: 'url',
  children: [{ text: '' }, image, { text: '' }],
}

const wrap = (
  children: Descendant[],
  start: Point,
  end: Point,
  backward = false,
  split = true
) => {
  const editor = createEditor()
  editor.isInline = node => 'url' in node || 'image' in node
  editor.isVoid = node => 'image' in node
  editor.children = children
  Transforms.select(
    editor,
    backward ? { anchor: end, focus: start } : { anchor: start, focus: end }
  )
  const wrapper = { url: 'url', children: [] }
  Transforms.wrapNodes(editor, wrapper, { split })
  return editor.children
}

describe('wrapping an inline around a selection across blocks', () => {
  for (const backward of [false, true]) {
    it(`skips a block that the selection starts at the end of (backward: ${backward})`, () => {
      assert.deepStrictEqual(
        wrap(
          [paragraph({ text: 'one' }), paragraph({ text: 'two' })],
          { path: [0, 0], offset: 3 },
          { path: [1, 0], offset: 3 },
          backward
        ),
        [paragraph({ text: 'one' }), linked('two')]
      )
    })

    it(`skips a block that the selection ends at the start of (backward: ${backward})`, () => {
      assert.deepStrictEqual(
        wrap(
          [paragraph({ text: 'one' }), paragraph({ text: 'two' })],
          { path: [0, 0], offset: 1 },
          { path: [1, 0], offset: 0 },
          backward
        ),
        [
          paragraph({ text: 'o' }, link('ne'), { text: '' }),
          paragraph({ text: 'two' }),
        ]
      )
    })
  }

  it('still wraps a block that the selection ends at the start of without split', () => {
    assert.deepStrictEqual(
      wrap(
        [paragraph({ text: 'one' }), paragraph({ text: 'two' })],
        { path: [0, 0], offset: 1 },
        { path: [1, 0], offset: 0 },
        false,
        false
      ),
      [linked('one'), linked('two')]
    )
  })

  it('still wraps an empty block inside the selection', () => {
    assert.deepStrictEqual(
      wrap(
        [
          paragraph({ text: 'one' }),
          paragraph({ text: '' }),
          paragraph({ text: 'two' }),
        ],
        { path: [0, 0], offset: 0 },
        { path: [2, 0], offset: 3 }
      ),
      [linked('one'), linked(''), linked('two')]
    )
  })

  it('still wraps an inline void that the selection starts in', () => {
    assert.deepStrictEqual(
      wrap(
        [
          paragraph({ text: 'one' }, image, { text: '' }),
          paragraph({ text: 'two' }),
        ],
        { path: [0, 1, 0], offset: 0 },
        { path: [1, 0], offset: 3 }
      ),
      [paragraph({ text: 'one' }, linkedImage, { text: '' }), linked('two')]
    )
  })

  it('still wraps the text of a block void that the selection starts at the end of', () => {
    const editor = createEditor()
    editor.isInline = node => 'url' in node
    editor.isVoid = node => 'image' in node
    const blockVoid = { image: true, children: [{ text: 'one' }] }
    editor.children = [blockVoid, paragraph({ text: 'two' })]
    const at = {
      anchor: { path: [0, 0], offset: 3 },
      focus: { path: [1, 0], offset: 3 },
    }
    const wrapper = { url: 'url', children: [] }
    Transforms.wrapNodes(editor, wrapper, { at, split: true, voids: true })
    assert.deepStrictEqual(editor.children, [
      { ...blockVoid, ...linked('one') },
      linked('two'),
    ])
  })
})
