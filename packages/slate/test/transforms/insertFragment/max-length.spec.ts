import assert from 'assert'
import { createEditor, Editor, Element, Node, Transforms } from 'slate'

const block = (text: string): Element => ({ children: [{ text }] })

const withMaxLength = (editor: Editor, maxLength: number) => {
  const { apply } = editor
  let trimming = false

  editor.apply = op => {
    apply(op)
    const overflow = Node.string(editor).length - maxLength
    if (trimming || overflow <= 0 || !editor.selection) return

    const { focus } = editor.selection
    const start =
      Editor.before(editor, focus, { distance: overflow }) ??
      Editor.start(editor, [])
    trimming = true
    Transforms.delete(editor, { at: { anchor: start, focus } })
    trimming = false
  }

  return editor
}

describe('insertFragment into an empty block with a maximum length', () => {
  for (const [name, fragment] of [
    ['one block', [block('0123456789abc')]],
    ['several blocks', [block('01234'), block('56789abc')]],
  ] as const) {
    it(`trims the end of ${name}`, () => {
      const editor = withMaxLength(createEditor(), 10)
      editor.children = [block('')]
      Transforms.select(editor, Editor.start(editor, []))
      Transforms.insertFragment(editor, [...fragment])
      assert.strictEqual(Editor.string(editor, []), '0123456789')
      assert.strictEqual(editor.children.length, fragment.length)
      assert.deepStrictEqual(editor.selection?.focus, Editor.end(editor, []))
    })
  }
})
