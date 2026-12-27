import assert from 'assert'
import { createEditor, Editor, Node, Text, Transforms } from 'slate'

describe('a range that ends in a void', () => {
  const image = { type: 'image', children: [{ text: '' }] } as any
  const mention = { type: 'mention', children: [{ text: '' }] } as any

  const createVoidEditor = (
    children: any[],
    end: number[],
    backward: boolean
  ) => {
    const editor = createEditor()
    editor.isInline = element => 'type' in element && element.type === 'mention'
    editor.isVoid = element =>
      'type' in element && ['mention', 'image'].includes(element.type as string)
    editor.children = children
    const points = [Editor.start(editor, []), Editor.start(editor, end)]
    const [anchor, focus] = backward ? points.reverse() : points
    Transforms.select(editor, { anchor, focus })
    return editor
  }

  for (const backward of [false, true]) {
    it(`sets nodes in every selected block with backward=${backward}`, () => {
      const editor = createVoidEditor(
        [
          { children: [{ text: 'one' }] },
          { children: [{ text: 'two' }] },
          image,
        ],
        [2],
        backward
      )
      const { selection } = editor
      assert.deepStrictEqual(Editor.unhangRange(editor, selection!), selection)
      Transforms.setNodes(editor, { align: 'center' } as any)
      assert.deepStrictEqual(
        editor.children.map(node => 'align' in node),
        [true, true, true]
      )
    })

    it(`marks the text before an inline void with backward=${backward}`, () => {
      const editor = createVoidEditor(
        [
          {
            children: [
              { text: 'one' },
              { text: 'two', italic: true },
              mention,
              { text: 'end' },
            ],
          },
        ],
        [0, 2],
        backward
      )
      Transforms.setNodes(editor, { bold: true } as any, {
        match: Text.isText,
        split: true,
      })
      assert.deepStrictEqual(
        Array.from(Node.texts(editor), ([node]) => [node.text, 'bold' in node]),
        [
          ['one', true],
          ['two', true],
          ['', false],
          ['end', false],
        ]
      )
    })
  }
})
