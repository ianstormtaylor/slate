import { createEditor, Descendant, Node, Point } from 'slate'
import { withReact } from '../src'

describe('deleteBackward with the line unit', () => {
  test('does not throw when the editor has no DOM to measure lines against', () => {
    const editor = withReact(createEditor())
    const initialValue: Descendant[] = [
      { type: 'paragraph', children: [{ text: 'hello world' }] } as Descendant,
    ]
    editor.children = initialValue
    editor.selection = {
      anchor: { path: [0, 0], offset: 11 },
      focus: { path: [0, 0], offset: 11 },
    }

    expect(() => editor.deleteBackward('line')).not.toThrow()
    expect('hello world'.startsWith(Node.string(editor))).toBe(true)
  })
})

describe('deleteForward with the line unit', () => {
  const typeOf = (node: object) => (node as { type?: string }).type ?? ''
  const mention = { type: 'mention', children: [{ text: '' }] }
  const badge = { type: 'badge', children: [{ text: 'new' }] }

  const deleteLine = (
    blocks: object[][],
    anchor: Point,
    focus: Point = anchor
  ) => {
    const editor = withReact(createEditor())
    editor.isInline = node =>
      ['mention', 'badge', 'link'].includes(typeOf(node))
    editor.isVoid = node => typeOf(node) === 'mention'
    editor.isElementReadOnly = node => typeOf(node) === 'badge'
    editor.children = blocks.map(children => ({ children })) as Descendant[]
    editor.selection = { anchor, focus }
    editor.deleteForward('line')
    return editor.children.map(block => Node.string(block))
  }

  test('stops before the next line break', () => {
    expect(
      deleteLine([[{ text: 'one\ntwo three\nfour' }]], {
        path: [0, 0],
        offset: 8,
      })
    ).toEqual(['one\ntwo \nfour'])
  })

  test('deletes only the line break right after the caret', () => {
    expect(
      deleteLine([[{ text: 'one\ntwo' }]], { path: [0, 0], offset: 3 })
    ).toEqual(['onetwo'])
  })

  test('deletes only the line break at the start of the next text', () => {
    expect(
      deleteLine([[{ text: 'one', bold: true }, { text: '\ntwo' }]], {
        path: [0, 0],
        offset: 3,
      })
    ).toEqual(['onetwo'])
  })

  test('deletes a mention and the text after it', () => {
    expect(
      deleteLine([[{ text: 'one ' }, mention, { text: ' two' }]], {
        path: [0, 0],
        offset: 2,
      })
    ).toEqual(['on'])
  })

  test('deletes a read-only inline before the line break', () => {
    const link = { type: 'link', children: [{ text: '\ntwo' }] }

    expect(
      deleteLine([[{ text: 'one' }, badge, { text: '' }, link, { text: '' }]], {
        path: [0, 0],
        offset: 0,
      })
    ).toEqual(['\ntwo'])
  })

  test('joins the next block at the end of a block', () => {
    expect(
      deleteLine([[{ text: 'one' }], [{ text: 'two\nthree' }]], {
        path: [0, 0],
        offset: 3,
      })
    ).toEqual(['onetwo\nthree'])
  })

  test('joins the next block at the end of a link that ends a block', () => {
    const link = { type: 'link', children: [{ text: 'one' }] }

    expect(
      deleteLine([[{ text: '' }, link, { text: '' }], [{ text: 'two' }]], {
        path: [0, 1, 0],
        offset: 3,
      })
    ).toEqual(['onetwo'])
  })

  test('deletes nothing at the end of the document', () => {
    expect(
      deleteLine([[{ text: 'one' }]], { path: [0, 0], offset: 3 })
    ).toEqual(['one'])
  })

  test('deletes nothing when the selection is expanded', () => {
    expect(
      deleteLine(
        [[{ text: 'one\ntwo' }]],
        { path: [0, 0], offset: 0 },
        { path: [0, 0], offset: 2 }
      )
    ).toEqual(['one\ntwo'])
  })

  test('leaves the word unit alone', () => {
    const editor = withReact(createEditor())
    editor.children = [{ children: [{ text: 'one two' }] }]
    editor.selection = {
      anchor: { path: [0, 0], offset: 0 },
      focus: { path: [0, 0], offset: 0 },
    }
    editor.deleteForward('word')

    expect(Node.string(editor)).toBe(' two')
  })
})
