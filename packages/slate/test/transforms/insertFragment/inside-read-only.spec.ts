import assert from 'assert'
import { createEditor, Descendant, Editor, Transforms } from 'slate'

const text = (value: string) => ({ text: value })
const block = (...children: any[]) => ({ children }) as Descendant
const typed = (type: string, ...children: any[]) =>
  ({ type, children }) as Descendant

const setup = (children: Descendant[]) => {
  const editor = createEditor()
  editor.isInline = node => ['badge', 'link'].includes((node as any).type)
  editor.isElementReadOnly = node =>
    ['badge', 'card'].includes((node as any).type)
  editor.children = structuredClone(children)
  return editor
}

const fragments: [string, Descendant[]][] = [
  ['text', [text('X')]],
  ['one block', [block(text('X'))]],
  ['several blocks', [block(text('X')), block(text('Y'))]],
]

const badge = [block(text('one'), typed('badge', text('tag')), text('two'))]

const inside: [string, Descendant[], number[], number][] = [
  ['a read-only inline', badge, [0, 1, 0], 1],
  ['a read-only block', [typed('card', text('card'))], [0, 0], 2],
  ['the start of a read-only block', [typed('card', text('card'))], [0, 0], 0],
  ['the end of a read-only block', [typed('card', text('card'))], [0, 0], 4],
  [
    'a block inside a read-only block',
    [typed('card', block(text('card')))],
    [0, 0, 0],
    2,
  ],
  [
    'the end of a link inside a read-only block',
    [typed('card', text('a'), typed('link', text('link')), text('b'))],
    [0, 1, 0],
    4,
  ],
]

describe('insertFragment inside a read-only element', () => {
  for (const [place, children, path, offset] of inside) {
    for (const [name, fragment] of fragments) {
      for (const explicit of [false, true]) {
        it(`leaves ${place} alone for ${name} (at: ${explicit})`, () => {
          const editor = setup(children)
          const point = { path, offset }
          if (!explicit) Transforms.select(editor, point)
          const selection = editor.selection

          Transforms.insertFragment(
            editor,
            fragment,
            explicit ? { at: point } : undefined
          )

          assert.deepStrictEqual(editor.children, children)
          assert.deepStrictEqual(editor.selection, selection)
        })
      }
    }
  }

  for (const [edge, offset, before, after] of [
    ['start', 0, 'oneX', 'two'],
    ['end', 3, 'one', 'Xtwo'],
  ] as const) {
    it(`inserts next to a read-only inline from its ${edge}`, () => {
      const editor = setup(badge)
      Transforms.select(editor, { path: [0, 1, 0], offset })

      Editor.insertFragment(editor, [block(text('X'))])

      assert.deepStrictEqual(editor.children, [
        block(text(before), typed('badge', text('tag')), text(after)),
      ])
    })
  }

  it('inserts inside a read-only inline with voids', () => {
    const editor = setup(badge)

    Transforms.insertFragment(editor, [text('X')], {
      at: { path: [0, 1, 0], offset: 1 },
      voids: true,
    })

    assert.strictEqual(Editor.string(editor, [], { voids: true }), 'onetXagtwo')
  })
})
