import assert from 'assert'
import { createEditor, Editor, Element, Point, Transforms } from 'slate'

const mention = { type: 'mention', children: [{ text: '' }] } as any
const image = { type: 'image', children: [{ text: '' }] } as any
const tag = (...children: any[]) => ({ type: 'tag', children }) as any
const block = (...children: any[]) => ({ children }) as Element
const text = (value: string) => ({ text: value })
const point = (path: number[], offset: number) => ({ path, offset })

const cases: [string, Element[], Point, Point, string[], Point][] = [
  [
    'text to an inline void',
    [block(text('one'), mention, text(' end'))],
    point([0, 0], 1),
    point([0, 1, 0], 0),
    ['oX end'],
    point([0, 0], 2),
  ],
  [
    'the start of an earlier block to an inline void',
    [block(text('one')), block(text('two'), mention, text(' end'))],
    point([0, 0], 0),
    point([1, 1, 0], 0),
    ['X end'],
    point([0, 0], 1),
  ],
  [
    'text to a block void',
    [block(text('one')), image, block(text('two'))],
    point([0, 0], 1),
    point([1, 0], 0),
    ['oX', 'two'],
    point([0, 0], 2),
  ],
  [
    'an inline void to an inline void in another block',
    [
      block(text(''), mention, text('')),
      block(text('one'), mention, text(' end')),
    ],
    point([0, 1, 0], 0),
    point([1, 1, 0], 0),
    ['X end'],
    point([0, 0], 1),
  ],
  [
    'a block void to a block void',
    [image, image, block(text('end'))],
    point([0, 0], 0),
    point([1, 0], 0),
    ['X', 'end'],
    point([0, 0], 1),
  ],
  [
    'the whole document, ending in a block void',
    [block(text('one')), image],
    point([0, 0], 0),
    point([1, 0], 0),
    ['X'],
    point([0, 0], 1),
  ],
]

const readOnlyCases: typeof cases = [
  [
    'an inline void to an inline void inside a read-only inline',
    [
      block(text(''), mention, text('')),
      block(text('one'), tag(text('tag'), mention, text('')), text(' end')),
    ],
    point([0, 1, 0], 0),
    point([1, 1, 1, 0], 0),
    ['X end'],
    point([0, 0], 1),
  ],
  [
    'a block void to a read-only inline in the next block',
    [image, block(text('one'), tag(text('tag')), text(' end'))],
    point([0, 0], 0),
    point([1, 1, 0], 1),
    ['X end'],
    point([0, 0], 1),
  ],
]

const inserts: [string, (editor: Editor) => void][] = [
  ['Editor.insertText', editor => Editor.insertText(editor, 'X')],
  ['Transforms.insertText', editor => Transforms.insertText(editor, 'X')],
  [
    'Transforms.insertFragment',
    editor => Transforms.insertFragment(editor, [block(text('X'))]),
  ],
]

const createVoidEditor = (children: Element[]) => {
  const editor = createEditor()
  editor.isInline = element =>
    ['mention', 'tag'].includes((element as any).type)
  editor.isVoid = element =>
    ['mention', 'image'].includes((element as any).type)
  editor.isElementReadOnly = element => (element as any).type === 'tag'
  editor.children = structuredClone(children)
  return editor
}

describe('inserting over an expanded selection that ends in a void', () => {
  for (const [insertName, insert] of inserts) {
    for (const [name, children, start, end, blocks, caret] of [
      ...cases,
      ...readOnlyCases,
    ]) {
      for (const backward of [false, true]) {
        it(`${insertName} replaces ${name}, backward=${backward}`, () => {
          const editor = createVoidEditor(children)
          const [anchor, focus] = backward ? [end, start] : [start, end]
          Transforms.select(editor, { anchor, focus })
          insert(editor)
          assert.deepStrictEqual(
            editor.children,
            blocks.map(value => block(text(value)))
          )
          assert.deepStrictEqual(editor.selection, {
            anchor: caret,
            focus: caret,
          })
          assert.equal(Editor.pointRefs(editor).size, 0)
        })
      }
    }

    it(`${insertName} keeps a void when the selection is inside it`, () => {
      const children = [
        { type: 'image', children: [{ text: 'caption' }] } as any,
        block(text('end')),
      ]
      const editor = createVoidEditor(children)
      const selection = { anchor: point([0, 0], 1), focus: point([0, 0], 3) }
      Transforms.select(editor, selection)
      insert(editor)
      assert.deepStrictEqual(editor.children, children)
      assert.deepStrictEqual(editor.selection, selection)
    })
  }

  const badge = tag(text('badge'))
  const overBadge = (...children: any[]) => {
    const editor = createVoidEditor([block(...children)])
    Transforms.select(editor, {
      anchor: point([0, 1, 0], 0),
      focus: point([0, 1, 0], 5),
    })
    return editor
  }

  it('Transforms.insertFragment adds no empty block before an image', () => {
    const editor = overBadge(text(''), badge, text(' def'))
    Transforms.insertFragment(editor, [image])
    assert.deepStrictEqual(editor.children, [image, block(text(' def'))])
  })

  it('Transforms.insertFragment keeps the type of a pasted heading', () => {
    const heading = { type: 'heading', children: [text('title')] } as any
    const editor = overBadge(text(''), badge, text(' def'))
    Transforms.insertFragment(editor, [heading, block(text('text'))])
    assert.deepStrictEqual(editor.children, [heading, block(text('text def'))])
  })

  it('Editor.insertText uses the marks before a read-only inline', () => {
    const bold = { text: 'bold', bold: true } as any
    const italic = { text: 'italic', italic: true } as any
    const editor = overBadge(bold, badge, italic)
    Editor.insertText(editor, 'X')
    assert.deepStrictEqual(editor.children, [
      block({ text: 'boldX', bold: true }, italic),
    ])
  })
})
