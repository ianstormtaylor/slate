import assert from 'assert'
import { createEditor, Editor, Node, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })

describe('root normalization after text edits', () => {
  it('still visits the root without rereading unrelated blocks', () => {
    const editor = createEditor()
    let reads = 0
    const sibling = Object.defineProperty(block('other'), 'text', {
      get() {
        reads++
        return undefined
      },
    })
    editor.children = [block('a'), sibling]
    Editor.normalize(editor, { force: true })
    Transforms.select(editor, Editor.end(editor, [0]))
    const { normalizeNode } = editor
    let roots = 0
    editor.normalizeNode = (entry, options) => {
      if (entry[0] === editor) roots++
      normalizeNode(entry, options)
    }

    reads = 0
    editor.insertText('b')
    editor.apply({ type: 'remove_text', path: [0, 0], offset: 1, text: 'b' })
    assert.strictEqual(roots, 2)
    assert.strictEqual(reads, 0)
    assert.strictEqual(Node.string(editor.children[0]), 'a')
  })

  it('checks the first edit and edits after replacing children', () => {
    const editor = createEditor()
    for (const text of ['a', 'b']) {
      editor.children = [block(text), { text: 'invalid' }]
      editor.apply({ type: 'insert_text', path: [0, 0], offset: 1, text: '!' })
      assert.deepStrictEqual(editor.children, [block(`${text}!`)])
    }
  })

  it('checks structural changes before or during deferred normalization', () => {
    const editor = createEditor()
    editor.children = [block('a')]
    Editor.normalize(editor, { force: true })
    const insertInvalid = () =>
      editor.apply({ type: 'insert_node', path: [1], node: { text: 'x' } })

    Editor.withoutNormalizing(editor, () => {
      insertInvalid()
      editor.apply({ type: 'insert_text', path: [0, 0], offset: 1, text: 'b' })
    })
    assert.deepStrictEqual(editor.children, [block('ab')])

    let nested = false
    const { normalizeNode } = editor
    editor.normalizeNode = (entry, options) => {
      if (!nested && entry[0] === editor) {
        nested = true
        insertInvalid()
        normalizeNode(entry, options)
        assert.strictEqual(editor.children.length, 1)
        return
      }
      normalizeNode(entry, options)
    }
    editor.apply({ type: 'insert_text', path: [0, 0], offset: 2, text: 'c' })
    assert(nested)
    assert.deepStrictEqual(editor.children, [block('abc')])
  })

  it('honors inline rules that depend on other blocks or external state', () => {
    const editor = createEditor()
    const second = block('second')
    const third = block('third')
    editor.children = [block('a'), second, third]
    Editor.normalize(editor, { force: true })
    let hideThird = false
    editor.isInline = element =>
      (element === second && Node.string(editor.children[0]) === 'ab') ||
      (element === third && hideThird)
    editor.apply({ type: 'insert_text', path: [0, 0], offset: 1, text: 'b' })
    assert.deepStrictEqual(editor.children, [block('ab'), third])
    hideThird = true
    editor.apply({ type: 'remove_text', path: [0, 0], offset: 1, text: 'b' })
    assert.deepStrictEqual(editor.children, [block('a')])
  })

  it('always rechecks the root when forced', () => {
    const editor = createEditor()
    editor.children = [block('a'), block('b')]
    Editor.normalize(editor, { force: true })
    Editor.setNormalizing(editor, false)
    editor.apply({ type: 'insert_text', path: [0, 0], offset: 1, text: '!' })
    // Simulate a host asking Slate to repair an in-place mutation while a
    // text edit is still waiting for normalization.
    editor.children[1] = { text: 'invalid' }
    Editor.setNormalizing(editor, true)
    Editor.normalize(editor, { force: true })
    assert.deepStrictEqual(editor.children, [block('a!')])
  })
})
