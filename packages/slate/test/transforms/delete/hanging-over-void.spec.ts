import assert from 'assert'
import { createEditor, Descendant, Editor, Transforms } from 'slate'

const image = { type: 'image', children: [{ text: '' }] } as any
const mention = { type: 'mention', children: [{ text: '' }] } as any
const block = (...children: Descendant[]) => ({ children }) as any
const paragraph = (text: string) => block({ text })

describe('a selection that hangs into the block after a void', () => {
  for (const backward of [false, true]) {
    const createVoidEditor = (children: Descendant[]) => {
      const editor = createEditor()
      editor.isInline = element =>
        'type' in element && element.type === 'mention'
      editor.isVoid = element => 'type' in element
      editor.children = structuredClone(children)
      const start = Editor.start(editor, [])
      const end = Editor.start(editor, Editor.last(editor, [])[1].slice(0, -1))
      Transforms.select(editor, {
        anchor: backward ? end : start,
        focus: backward ? start : end,
      })
      return editor
    }

    const assertCaret = (editor: Editor, path: number[], offset: number) => {
      const point = { path, offset }
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    }

    const end = paragraph('end')

    const commands: [string, (editor: Editor) => void, string[], number][] = [
      ['delete', editor => Transforms.delete(editor), [''], 0],
      ['insertText', editor => Editor.insertText(editor, 'new'), ['new'], 0],
      [
        'insertText with marks',
        editor => {
          editor.marks = {}
          Editor.insertText(editor, 'new')
        },
        ['new'],
        0,
      ],
      // As without a void, the caret ends up in the block after the selection.
      ['insertBreak', editor => Editor.insertBreak(editor), ['', ''], 2],
      [
        'insertNodes',
        editor => Transforms.insertNodes(editor, paragraph('new')),
        ['', 'new'],
        1,
      ],
      [
        'insertFragment',
        editor => Transforms.insertFragment(editor, [paragraph('new')]),
        ['new'],
        0,
      ],
    ]

    for (const [name, run, texts, caretBlock] of commands) {
      const offset = texts[caretBlock]?.length ?? 0

      for (const [description, children] of [
        ['a void', [paragraph('one'), image]],
        ['two voids', [paragraph('one'), image, image]],
      ] as [string, Descendant[]][]) {
        it(`${name} replaces ${description}, backward=${backward}`, () => {
          const editor = createVoidEditor([...children, end])
          run(editor)
          assert.deepStrictEqual(editor.children, [
            ...texts.map(paragraph),
            end,
          ])
          assertCaret(editor, [caretBlock, 0], offset)
        })

        it(`${name} replaces ${description} in a container, backward=${backward}`, () => {
          const editor = createVoidEditor([block(...children, end)])
          run(editor)
          assert.deepStrictEqual(editor.children, [
            block(...texts.map(paragraph), end),
          ])
          assertCaret(editor, [0, caretBlock, 0], offset)
        })
      }
    }

    it(`delete removes a single void, backward=${backward}`, () => {
      const editor = createVoidEditor([image, end])
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [end])
      assertCaret(editor, [0, 0], 0)
    })

    it(`delete removes voids at both ends, backward=${backward}`, () => {
      const before = paragraph('before')
      const editor = createVoidEditor([
        before,
        image,
        paragraph('one'),
        image,
        end,
      ])
      Transforms.setPoint(
        editor,
        { path: [1, 0], offset: 0 },
        { edge: 'start' }
      )
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [before, paragraph(''), end])
      assertCaret(editor, [1, 0], 0)
    })

    it(`insertNodes stays in place after voids at both ends, backward=${backward}`, () => {
      const before = paragraph('before')
      const editor = createVoidEditor([before, image, image, end])
      Transforms.setPoint(
        editor,
        { path: [1, 0], offset: 0 },
        { edge: 'start' }
      )
      Transforms.insertNodes(editor, paragraph('new'))
      assert.deepStrictEqual(editor.children, [before, paragraph('new'), end])
      assertCaret(editor, [1, 0], 3)
    })

    it(`delete removes a container that only holds the void, backward=${backward}`, () => {
      const editor = createVoidEditor([paragraph('one'), block(image), end])
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [paragraph(''), end])
      assertCaret(editor, [0, 0], 0)
    })

    it(`delete keeps an isolated container that holds the void, backward=${backward}`, () => {
      const cell = { cell: true, children: [image] } as any
      const editor = createVoidEditor([paragraph('one'), cell, end])
      editor.isIsolated = element => 'cell' in element
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [
        paragraph(''),
        { cell: true, children: [{ text: '' }] },
        end,
      ])
      assertCaret(editor, [0, 0], 0)
    })

    it(`insertNodes keeps the empty block at the end of the document, backward=${backward}`, () => {
      const editor = createVoidEditor([paragraph('one'), image, paragraph('')])
      Transforms.insertNodes(editor, paragraph('new'))
      assert.deepStrictEqual(editor.children, ['', 'new', ''].map(paragraph))
      assertCaret(editor, [1, 0], 3)
    })

    it(`delete keeps a void before the selection, backward=${backward}`, () => {
      const editor = createVoidEditor([image, paragraph('one'), end])
      Transforms.setPoint(
        editor,
        { path: [1, 0], offset: 0 },
        { edge: 'start' }
      )
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [image, paragraph(''), end])
      assertCaret(editor, [1, 0], 0)
    })

    it(`delete still unhangs past an inline void, backward=${backward}`, () => {
      const editor = createVoidEditor([
        block({ text: 'one' }, mention, { text: '' }),
        end,
      ])
      Transforms.delete(editor)
      assert.deepStrictEqual(editor.children, [paragraph(''), end])
      assertCaret(editor, [0, 0], 0)
    })
  }
})
