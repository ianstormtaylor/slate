import assert from 'assert'
import { createEditor, Descendant, Editor, Node, Transforms } from 'slate'

const text = (value: string, marks = {}) => ({ text: value, ...marks })
const el = (type: string, ...children: any[]) =>
  ({ type, children }) as Descendant
const row = (...cells: Descendant[]) => [el('table', el('row', ...cells))]
const is = (type: string) => (node: Node) => (node as any).type === type

const setup = (cell: Descendant) => {
  const editor = createEditor()
  editor.isIsolated = is('cell')
  editor.isInline = is('link')
  editor.isVoid = is('image')
  editor.children = structuredClone(row(el('cell', text('Berlin')), cell))
  return editor
}

const paste = (cell: Descendant, offset: number, fragment: Descendant[]) => {
  const editor = setup(cell)
  Transforms.select(editor, { path: [0, 0, 1, 0], offset })
  Editor.insertFragment(editor, structuredClone(fragment))
  return editor
}

const empty = el('cell', text(''))
const paragraphs = [
  el('paragraph', text('one')),
  el('paragraph', text('two')),
  el('paragraph', text('three')),
]

describe('insertFragment into an isolated block', () => {
  const cases: [
    string,
    Descendant,
    number,
    Descendant[],
    Descendant,
    number,
  ][] = [
    [
      'keeps an empty cell when a paragraph is pasted',
      empty,
      0,
      [el('paragraph', text('Paris'))],
      el('cell', text('Paris')),
      5,
    ],
    [
      'keeps an empty cell when the text of another cell is pasted',
      empty,
      0,
      row(el('cell', text('Paris'))),
      el('cell', text('Paris')),
      5,
    ],
    [
      'joins several blocks with line breaks',
      el('cell', text('abcd')),
      2,
      paragraphs,
      el('cell', text('abone\ntwo\nthreecd')),
      15,
    ],
    [
      'keeps empty lines',
      empty,
      0,
      [paragraphs[0], el('paragraph', text('')), paragraphs[1]],
      el('cell', text('one\n\ntwo')),
      8,
    ],
  ]

  for (const [name, cell, offset, fragment, expected, caret] of cases) {
    it(name, () => {
      const editor = paste(cell, offset, fragment)
      const point = { path: [0, 0, 1, 0], offset: caret }
      assert.deepStrictEqual(
        editor.children,
        row(el('cell', text('Berlin')), expected)
      )
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })
  }

  it('keeps marks and inlines', () => {
    const editor = paste(empty, 0, [
      el('paragraph', text('a', { bold: true })),
      el('paragraph', text(''), el('link', text('b')), text('')),
      el('paragraph', text('c')),
    ])
    assert.deepStrictEqual(
      Node.get(editor, [0, 0, 1]),
      el(
        'cell',
        text('a\n', { bold: true }),
        el('link', text('b')),
        text('\nc')
      )
    )
  })

  it('adds a line break after a paragraph containing only a link', () => {
    const link = el('link', text('a'))
    const editor = paste(empty, 0, [
      el('paragraph', link),
      el('paragraph', text('b')),
    ])
    assert.deepStrictEqual(
      Node.get(editor, [0, 0, 1]),
      el('cell', text(''), link, text('\nb'))
    )
  })

  it('leaves the cell and selection unchanged for a childless block', () => {
    const editor = setup(empty)
    const point = { path: [0, 0, 0, 0], offset: 0 }
    Transforms.select(editor, point)
    Transforms.insertFragment(editor, [el('paragraph')], {
      at: [0, 0, 1],
      select: true,
    })
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), empty)
    )
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
  })

  it('replaces the selected text of a cell', () => {
    const editor = setup(el('cell', text('abcd')))
    Transforms.select(editor, Editor.range(editor, [0, 0, 1]))
    Editor.insertFragment(editor, structuredClone(paragraphs))
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), el('cell', text('one\ntwo\nthree')))
    )
  })

  it('still inserts blocks into a paragraph inside a cell', () => {
    const editor = setup(el('cell', el('paragraph', text(''))))
    Transforms.select(editor, { path: [0, 0, 1, 0, 0], offset: 0 })
    Editor.insertFragment(editor, structuredClone(paragraphs))
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), el('cell', ...paragraphs))
    )
  })

  it('still inserts a fragment with a block void as blocks', () => {
    const image = el('image', text(''))
    const editor = paste(empty, 0, [image])
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), image)
    )
  })

  it('still inserts blocks kept by shouldPreserve', () => {
    const list = el('list', el('item', text('one')))
    const editor = setup(empty)
    Transforms.insertFragment(editor, [structuredClone(list)], {
      at: [0, 0, 1],
      shouldPreserve: is('list'),
    })
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), list)
    )
  })

  it('joins paragraphs matched by shouldPreserve inside the cell', () => {
    const editor = setup(empty)
    Transforms.insertFragment(editor, structuredClone(paragraphs.slice(0, 2)), {
      at: [0, 0, 1],
      shouldPreserve: is('paragraph'),
    })
    assert.deepStrictEqual(
      editor.children,
      row(el('cell', text('Berlin')), el('cell', text('one\ntwo')))
    )
  })
})
