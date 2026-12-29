import assert from 'node:assert/strict'
import { createEditor, Descendant, Editor, Element, Node } from 'slate'

// Wrap a leaf in `depth` elements. `{}` is neither a text nor an element.
const nest = (leaf: object, depth: number) => {
  let node = leaf
  for (let i = 0; i < depth; i++) node = { children: [node] }
  return node as Descendant
}

const editorWith = (child: Descendant) => {
  const editor = createEditor()
  editor.children = [child]
  return editor
}

const deep = { deep: true }

const checks: [string, (node: Descendant) => boolean][] = [
  ['Element.isElement', node => Element.isElement(node, deep)],
  ['Element.isElementList', node => Element.isElementList([node], deep)],
  ['Element.isAncestor', node => Element.isAncestor(node, deep)],
  ['Node.isNode', node => Node.isNode(node, deep)],
  ['Node.isNodeList', node => Node.isNodeList([node], deep)],
  ['Editor.isEditor', node => Editor.isEditor(editorWith(node), deep)],
]

describe('deep checks', () => {
  for (const [name, check] of checks) {
    it(`${name} checks every descendant`, () => {
      for (const depth of [1, 2, 3, 4]) {
        assert.equal(check(nest({ text: '' }, depth)), true, `valid ${depth}`)
        assert.equal(check(nest({}, depth)), false, `invalid ${depth}`)
      }
    })
  }

  it('leaves the default checks shallow', () => {
    const node = nest({}, 2)
    assert.equal(Element.isElement(node), true)
    assert.equal(Node.isNodeList([node]), true)
    assert.equal(Editor.isEditor(editorWith(node)), true)
  })
})
