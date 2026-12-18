import assert from 'assert'
import { createEditor, Editor, Element, Transforms } from 'slate'
import { withHistory } from 'slate-history'

const paragraph = (text: string) => ({
  type: 'paragraph',
  children: [{ text }],
})

describe('mergeNodes targets', () => {
  it('merges the matching paragraphs without consuming the image between them', () => {
    const editor = withHistory(createEditor())
    editor.isVoid = node => node.type === 'image'
    const image = { type: 'image', url: 'logo.png', children: [{ text: '' }] }
    const original = [paragraph('A'), image, paragraph('B')]
    editor.children = original
    Transforms.select(editor, Editor.start(editor, [2]))

    Transforms.mergeNodes(editor, {
      at: [2],
      match: node => Element.isElement(node) && node.type === 'paragraph',
    })

    const merged = [paragraph('AB'), image]
    assert.deepStrictEqual(editor.children, merged)
    const point = { path: [0, 0], offset: 1 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    editor.undo()
    assert.deepStrictEqual(editor.children, original)
    editor.redo()
    assert.deepStrictEqual(editor.children, merged)
  })

  it('keeps a skipped block when the previous match is empty', () => {
    const editor = createEditor()
    const divider = { type: 'divider', children: [{ text: '' }] }
    editor.children = [paragraph(''), divider, paragraph('B')]

    Transforms.mergeNodes(editor, {
      at: [2],
      match: node => Element.isElement(node) && node.type === 'paragraph',
    })

    assert.deepStrictEqual(editor.children, [paragraph('B'), divider])
  })

  it('merges the block containing the caret with the one before it', () => {
    const editor = withHistory(createEditor())
    editor.children = ['one', 'two', 'three'].map(paragraph)
    const caret = { path: [1, 0], offset: 1 }
    Transforms.select(editor, caret)

    Transforms.mergeNodes(editor)

    assert.deepStrictEqual(editor.children, ['onetwo', 'three'].map(paragraph))
    const point = { path: [0, 0], offset: 4 }
    assert.deepStrictEqual(editor.selection, { anchor: point, focus: point })
    editor.undo()
    assert.deepStrictEqual(
      editor.children,
      ['one', 'two', 'three'].map(paragraph)
    )
    assert.deepStrictEqual(editor.selection, { anchor: caret, focus: caret })
  })

  it('accepts a point inside the last block', () => {
    const editor = createEditor()
    editor.children = ['one', 'two'].map(paragraph)
    Transforms.mergeNodes(editor, { at: { path: [1, 0], offset: 2 } })
    assert.deepStrictEqual(editor.children, [paragraph('onetwo')])
  })

  it('does not merge a quote into its own ancestor', () => {
    const editor = createEditor()
    const inner = { type: 'quote', children: [paragraph('b')] }
    const outer = { type: 'quote', children: [paragraph('a'), inner] }
    editor.children = [outer]

    Transforms.mergeNodes(editor, {
      at: Editor.start(editor, [0, 1, 0]),
      match: node => Element.isElement(node) && node.type === 'quote',
    })

    assert.deepStrictEqual(editor.operations, [])
    assert.deepStrictEqual(editor.children, [outer])
  })

  it('leaves the first block alone when the caret is inside it', () => {
    const editor = createEditor()
    editor.children = ['one', 'two'].map(paragraph)
    Transforms.mergeNodes(editor, { at: { path: [0, 0], offset: 1 } })
    assert.deepStrictEqual(editor.operations, [])
  })
})
