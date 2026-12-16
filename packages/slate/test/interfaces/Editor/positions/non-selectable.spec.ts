import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })
const point = (index: number, offset: number) => ({ path: [index, 0], offset })

const setup = (reverse: boolean) => {
  const editor = createEditor()
  editor.isSelectable = node => node.type !== 'hidden'
  editor.children = [
    block('ab'),
    { ...block('x'), type: 'hidden' },
    { ...block('y'), type: 'hidden' },
    block('cd'),
  ]
  Transforms.select(editor, reverse ? point(3, 0) : point(0, 2))
  return editor
}

describe('positions across non-selectable elements', () => {
  for (const reverse of [false, true]) {
    it(`visits each block boundary once (reverse: ${reverse})`, () => {
      const editor = setup(reverse)
      const expected = [
        point(0, 0),
        point(0, 1),
        point(0, 2),
        point(3, 0),
        point(3, 1),
        point(3, 2),
      ]

      const positions = Editor.positions(editor, {
        at: [],
        unit: 'character',
        reverse,
      })

      assert.deepStrictEqual(
        Array.from(positions),
        reverse ? expected.reverse() : expected
      )
    })

    it(`moves two characters across skipped blocks (reverse: ${reverse})`, () => {
      const editor = setup(reverse)
      Transforms.move(editor, { distance: 2, reverse })
      const caret = point(reverse ? 0 : 3, 1)
      assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
    })

    it(`deletes the boundary and one character (reverse: ${reverse})`, () => {
      const editor = setup(reverse)
      Transforms.delete(editor, { distance: 2, reverse })
      assert.deepStrictEqual(editor.children, [block(reverse ? 'acd' : 'abd')])
      const caret = point(0, reverse ? 1 : 2)
      assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
    })

    it(`counts the offset beside a non-selectable inline once (reverse: ${reverse})`, () => {
      const editor = createEditor()
      editor.isSelectable = node => node.type !== 'hidden'
      editor.isInline = node => node.type === 'hidden'
      editor.children = [
        {
          children: [
            { text: 'ab' },
            { ...block('x'), type: 'hidden' },
            { text: 'cd' },
          ],
        },
      ]
      const before = point(0, 2)
      const after = { path: [0, 2], offset: 0 }
      const positions = Editor.positions(editor, {
        at: { anchor: before, focus: after },
        reverse,
      })
      assert.deepStrictEqual(
        Array.from(positions),
        reverse ? [after, before] : [before, after]
      )
    })
  }
})
