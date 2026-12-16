import assert from 'assert'
import { createEditor, Editor, Range, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const block = (text: string) => ({ children: [{ text }] })
const tag = (text: string) => ({ ...block(text), type: 'tag' })

const setup = () => {
  const editor = withHistory(createEditor())
  editor.isInline = node => node.type === 'tag'
  editor.isElementReadOnly = node => node.type === 'tag' || node.type === 'card'
  editor.children = [
    {
      children: [
        { text: 'a' },
        tag('one'),
        { text: 'b' },
        tag('two'),
        { text: 'c' },
      ],
    },
  ]
  return editor
}

for (const method of ['insertText', 'insertFragment'] as const) {
  const replace = (editor: Editor, at?: Range) => {
    const options = at ? { at, select: false } : undefined
    if (method === 'insertText') {
      editor.insertText('X', options)
    } else {
      editor.insertFragment([block('X')], options)
    }
  }

  describe(`${method} over read-only elements`, () => {
    for (const reverse of [false, true]) {
      it(`replaces both read-only endpoints (reverse: ${reverse})`, () => {
        const editor = setup()
        const original = editor.children
        Transforms.select(editor, Editor.start(editor, [0, reverse ? 3 : 1]))
        Transforms.move(editor, {
          edge: 'focus',
          distance: 3,
          unit: 'character',
          reverse,
        })
        const selection = editor.selection

        replace(editor)

        assert.deepStrictEqual(editor.children, [block('aXc')])
        const point = { path: [0, 0], offset: 2 }
        assert.deepStrictEqual(editor.selection, {
          anchor: point,
          focus: point,
        })
        assert.strictEqual(Editor.pointRefs(editor).size, 0)
        editor.undo()
        assert.deepStrictEqual(editor.children, original)
        assert.deepStrictEqual(editor.selection, selection)
        editor.redo()
        assert.deepStrictEqual(editor.children, [block('aXc')])
      })
    }

    it('replaces one whole tag without moving an unrelated caret', () => {
      const editor = setup()
      editor.children.push(block('keep'))
      Transforms.select(editor, Editor.end(editor, [1]))
      const selection = editor.selection

      replace(editor, Editor.range(editor, [0, 1]))

      assert.deepStrictEqual(editor.children, [
        { children: [{ text: 'aXb' }, tag('two'), { text: 'c' }] },
        block('keep'),
      ])
      assert.deepStrictEqual(editor.selection, selection)
    })

    it('keeps adjacent paragraphs separate when replacing a read-only block', () => {
      const editor = setup()
      editor.children = [
        block('left'),
        { ...block('one'), type: 'card' },
        block('right'),
      ]
      Transforms.select(editor, Editor.range(editor, [1]))

      replace(editor)

      assert.deepStrictEqual(editor.children, [
        block('left'),
        block('X'),
        block('right'),
      ])
      const point = Editor.end(editor, [1])
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })

    it('can replace the only read-only block', () => {
      const editor = setup()
      editor.children = [{ ...block('one'), type: 'card' }]
      Transforms.select(editor, Editor.range(editor, [0]))

      replace(editor)

      assert.deepStrictEqual(editor.children, [block('X')])
      const point = Editor.end(editor, [0])
      assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    })
  })
}
