import assert from 'assert'
import { createEditor, Editor, Element, Transforms } from 'slate'

const mention = { type: 'mention', children: [{ text: '' }] } as any
const image = { type: 'image', children: [{ text: '' }] } as any
const one = { children: [{ text: 'one' }] }
const bold = { text: 'two', bold: true } as any

const createVoidEditor = (children: Element[], backward: boolean) => {
  const editor = createEditor()
  editor.isInline = element => 'type' in element && element.type === 'mention'
  editor.isVoid = element => 'type' in element
  editor.children = children
  const [[, voidPath]] = Editor.nodes(editor, {
    at: [],
    match: n => 'type' in n,
    reverse: true,
  })
  const start = Editor.start(editor, [])
  const end = Editor.start(editor, voidPath)
  Transforms.select(editor, {
    anchor: backward ? end : start,
    focus: backward ? start : end,
  })
  return editor
}

const documents: [string, Element[]][] = [
  ['an earlier block', [one, { children: [bold, mention, { text: 'end' }] }]],
  [
    'several texts',
    [{ children: [{ text: 'one' }, bold, mention, { text: 'end' }] }],
  ],
  [
    'several voids',
    [
      {
        children: [
          { text: '' },
          mention,
          { text: '' },
          mention,
          { text: 'end' },
        ],
      },
    ],
  ],
]

describe('an expanded selection that ends in a void', () => {
  for (const backward of [false, true]) {
    for (const [name, children] of documents) {
      it(`delete removes ${name} and the inline void, backward=${backward}`, () => {
        const editor = createVoidEditor(children, backward)
        Transforms.delete(editor)
        assert.deepStrictEqual(editor.children, [
          { children: [{ text: 'end' }] },
        ])
        const point = { path: [0, 0], offset: 0 }
        assert.deepStrictEqual(editor.selection, {
          anchor: point,
          focus: point,
        })
      })

      it(`insertBreak replaces ${name} and the inline void with a break, backward=${backward}`, () => {
        const editor = createVoidEditor(children, backward)
        Editor.insertBreak(editor)
        assert.deepStrictEqual(editor.children, [
          { children: [{ text: '' }] },
          { children: [{ text: 'end' }] },
        ])
        const point = { path: [1, 0], offset: 0 }
        assert.deepStrictEqual(editor.selection, {
          anchor: point,
          focus: point,
        })
      })
    }

    it(`delete removes a block void at the end, backward=${backward}`, () => {
      const editor = createVoidEditor(
        [one, image, { children: [{ text: 'end' }] }],
        backward
      )
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: '' }] },
        { children: [{ text: 'end' }] },
      ])
    })
  }

  it('insertBreak keeps the text before a selection inside a line', () => {
    const editor = createVoidEditor(
      [{ children: [{ text: 'one' }, mention, { text: 'end' }] }],
      false
    )
    Transforms.setPoint(editor, { offset: 1 }, { edge: 'start' })
    Editor.insertBreak(editor)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'o' }] },
      { children: [{ text: 'end' }] },
    ])
  })

  for (const backward of [false, true]) {
    it(`insertBreak collapses the selection after removing a block void, backward=${backward}`, () => {
      const editor = createVoidEditor(
        [
          { children: [{ text: 'one' }, bold] },
          image,
          { children: [{ text: 'end' }] },
        ],
        backward
      )
      Editor.insertBreak(editor)
      assert.deepStrictEqual(editor.children, [
        { children: [{ text: '' }] },
        { children: [{ text: 'end' }] },
      ])
      const point = { path: [0, 0], offset: 0 }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })
  }

  it('insertBreak adds no extra block when a selection inside a line ends in a block void', () => {
    const editor = createVoidEditor(
      [one, image, { children: [{ text: 'end' }] }],
      false
    )
    Transforms.setPoint(editor, { offset: 1 }, { edge: 'start' })
    Editor.insertBreak(editor)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'o' }] },
      { children: [{ text: 'end' }] },
    ])
    const point = { path: [0, 0], offset: 1 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('insertBreak adds no extra block when the block void is inside a container', () => {
    const editor = createVoidEditor(
      [{ children: [one, image, { children: [{ text: 'end' }] }] }],
      false
    )
    Transforms.setPoint(editor, { offset: 1 }, { edge: 'start' })
    Editor.insertBreak(editor)
    assert.deepStrictEqual(editor.children, [
      {
        children: [
          { children: [{ text: 'o' }] },
          { children: [{ text: 'end' }] },
        ],
      },
    ])
  })

  it('insertBreak leaves the next block alone when no text follows the inline void', () => {
    const editor = createVoidEditor(
      [
        { children: [{ text: 'one' }, mention] },
        { children: [{ text: 'end' }] },
      ],
      false
    )
    Transforms.setPoint(editor, { offset: 1 }, { edge: 'start' })
    Editor.insertBreak(editor)
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: 'o' }] },
      { children: [{ text: 'end' }] },
    ])
  })

  it('delete with voids keeps the caret out of the inline void', () => {
    const editor = createVoidEditor(
      [{ children: [{ text: 'one' }, bold, mention, { text: 'end' }] }],
      false
    )
    Transforms.delete(editor, { voids: true })
    const point = { path: [0, 0], offset: 0 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('delete still unhangs an ordinary range', () => {
    const editor = createEditor()
    editor.children = [one, { children: [{ text: 'end' }] }]
    Transforms.delete(editor, {
      at: {
        anchor: Editor.start(editor, [0]),
        focus: Editor.start(editor, [1]),
      },
    })
    assert.deepStrictEqual(editor.children, [
      { children: [{ text: '' }] },
      { children: [{ text: 'end' }] },
    ])
  })
})
