import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })

const setup = () => {
  const editor = createEditor()
  editor.children = [block('a'), block('b')]
  Editor.normalize(editor, { force: true })
  Transforms.select(editor, Editor.end(editor, [0]))
  return editor
}

describe('root normalization after text edits', () => {
  it('still calls the root normalizer for inserts and removals', () => {
    const editor = setup()
    const { normalizeNode } = editor
    let visits = 0
    editor.normalizeNode = (entry, options) => {
      if (entry[0] === editor) visits++
      normalizeNode(entry, options)
    }
    editor.insertText('!')
    editor.deleteBackward('character')
    assert.strictEqual(visits, 2)
    assert.deepStrictEqual(editor.children, [block('a'), block('b')])
  })

  it('removes even empty text when the root array is reused', () => {
    const editor = setup()
    editor.children[1] = { text: '' }
    editor.insertText('!')
    assert.deepStrictEqual(editor.children, [block('a!')])
  })

  it('recognizes only string text on a sibling modified in place', () => {
    const editor = setup()
    const sibling = editor.children[1]
    Object.assign(sibling, { text: 42 })
    editor.insertText('!')
    assert.strictEqual(editor.children[1], sibling)
    Object.assign(sibling, { text: 'invalid' })
    editor.insertText('!')
    assert.deepStrictEqual(editor.children, [block('a!!')])
  })

  it('repairs structural changes between batched text edits', () => {
    const editor = setup()
    Editor.withoutNormalizing(editor, () => {
      editor.insertText('!')
      Transforms.insertNodes(editor, { text: 'invalid' }, { at: [1] })
      editor.insertText('?')
    })
    assert.deepStrictEqual(editor.children, [block('a!?'), block('b')])
  })

  it('honors a custom inline rule when its result changes', () => {
    const editor = setup()
    const sibling = editor.children[1]
    let inline = false
    editor.isInline = node => node === sibling && inline
    editor.insertText('!')
    assert.strictEqual(editor.children[1], sibling)
    inline = true
    editor.deleteBackward('character')
    assert.deepStrictEqual(editor.children, [block('a')])
  })

  it('always repairs the root on forced normalization', () => {
    const editor = setup()
    editor.children[1] = { text: 'invalid' }
    Editor.normalize(editor, { force: true })
    assert.deepStrictEqual(editor.children, [block('a')])
  })
})
