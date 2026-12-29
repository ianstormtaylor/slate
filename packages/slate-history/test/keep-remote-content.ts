import assert from 'assert'
import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Node,
  Operation,
  Transforms,
} from 'slate'
import { HistoryEditor, withHistory } from '..'
import { transformOperation, transformOperations } from '../src/rebase'

const block = (text: string): Element => ({
  type: 'paragraph',
  children: [{ text }],
})

const setup = (children: Descendant[]) => {
  const editor = withHistory(createEditor(), { keepRemoteContent: true })
  const { isInline } = editor
  editor.isInline = element => element.inline === true || isInline(element)
  editor.children = children
  return editor
}

const strings = (editor: Editor) =>
  editor.children.map(node => Node.string(node))

const remote = (editor: HistoryEditor, fn: () => void) => {
  HistoryEditor.withNewBatch(editor, () => {})
  HistoryEditor.withoutSaving(editor, fn)
}

describe('undo with keepRemoteContent', () => {
  it('removes remote typing with the block by default', () => {
    const editor = withHistory(createEditor())
    editor.children = [block('a')]
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    remote(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 2 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a'])
  })

  it('keeps remote typing in a block the undo removes', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    remote(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 2 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'R'])
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'loRcal'])
  })

  it('keeps remote typing in two leaves of a block the undo removes', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      {
        type: 'paragraph',
        children: [{ text: 'lo' }, { text: 'cal', bold: true }],
      },
      { at: [1] }
    )
    remote(editor, () => {
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 1 } })
      Transforms.insertText(editor, 'S', { at: { path: [1, 1], offset: 1 } })
    })
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'paragraph',
      children: [{ text: 'R' }, { text: 'S', bold: true }],
    })
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'lRocSal'])
  })

  it('keeps remote typing in two leaves in either order', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      {
        type: 'paragraph',
        children: [{ text: 'lo' }, { text: 'cal', bold: true }],
      },
      { at: [1] }
    )
    remote(editor, () => {
      Transforms.insertText(editor, 'S', { at: { path: [1, 1], offset: 1 } })
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 1 } })
    })
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'paragraph',
      children: [{ text: 'R' }, { text: 'S', bold: true }],
    })
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'lRocSal'])
  })

  it('redoes the marked text between remote edits that merge on undo', () => {
    for (const reverse of [false, true]) {
      const editor = setup([block('a')])
      const node: Element = {
        type: 'paragraph',
        children: [{ text: 'ab' }, { text: 'cd', bold: true }, { text: 'ef' }],
      }
      Transforms.insertNodes(editor, node, { at: [1] })
      remote(editor, () => {
        for (const index of reverse ? [2, 0] : [0, 2]) {
          Transforms.insertText(editor, index === 0 ? 'R' : 'S', {
            at: { path: [1, index], offset: 1 },
          })
        }
      })
      const before = editor.children
      editor.undo()
      assert.deepStrictEqual(editor.children[1], block('RS'))
      editor.redo()
      assert.deepStrictEqual(editor.children, before)
    }
  })

  it('does not split a block that a remote edit explicitly merged', () => {
    const editor = setup([
      block('a'),
      { type: 'paragraph', children: [{ text: 'b', bold: true }] },
    ])
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    editor.undo()
    remote(editor, () => Transforms.mergeNodes(editor, { at: [1] }))
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['ab'])
  })

  it('keeps two remote insertions in the same leaf', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    remote(editor, () => {
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 1 } })
      Transforms.insertText(editor, 'S', { at: { path: [1, 0], offset: 4 } })
    })
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'RS'])
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'lRocSal'])
  })

  it('keeps only the leaf the remote side typed into', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      {
        type: 'paragraph',
        children: [{ text: 'lo' }, { text: 'cal', bold: true }],
      },
      { at: [1] }
    )
    remote(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 1], offset: 1 } })
    )
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'paragraph',
      children: [{ text: 'R', bold: true }],
    })
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'locRal'])
  })

  it('keeps remote typing inside a link', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      {
        type: 'paragraph',
        children: [
          { text: 'x' },
          { type: 'link', inline: true, children: [{ text: 'ab' }] },
          { text: 'y' },
        ],
      },
      { at: [1] }
    )
    remote(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 1, 0], offset: 1 } })
    )
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'paragraph',
      children: [
        { text: '' },
        { type: 'link', inline: true, children: [{ text: 'R' }] },
        { text: '' },
      ],
    })
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'xaRby'])
  })

  it('keeps a remote block inside a container the undo removes', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      { type: 'quote', children: [block('q1'), block('q2')] },
      { at: [1] }
    )
    remote(editor, () =>
      Transforms.insertNodes(editor, block('R'), { at: [1, 1] })
    )
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'quote',
      children: [block('R')],
    })
    editor.redo()
    assert.deepStrictEqual(
      (editor.children[1] as Element).children.map(node => Node.string(node)),
      ['q1', 'R', 'q2']
    )
  })

  it('keeps remote typing after a remote split of the block', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    remote(editor, () => {
      Transforms.splitNodes(editor, {
        at: { path: [1, 0], offset: 2 },
        always: true,
      })
      Transforms.insertText(editor, 'R', { at: { path: [2, 0], offset: 1 } })
    })
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'R'])
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'lo', 'cRal'])
  })

  it('keeps remote typing when undoing a break and the text after it', () => {
    const editor = setup([block('Base line')])
    Transforms.select(editor, Editor.end(editor, []))
    HistoryEditor.withNewBatch(editor, () => editor.insertBreak())
    HistoryEditor.withNewBatch(editor, () => editor.insertText('AAA'))
    remote(editor, () =>
      Transforms.insertText(editor, 'BBB', { at: { path: [1, 0], offset: 3 } })
    )
    editor.undo()
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['Base lineBBB'])
  })

  it('undoes an earlier block after keeping remote text in a later one', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(editor, block('local'), { at: [1] })
    HistoryEditor.withNewBatch(editor, () =>
      Transforms.insertNodes(editor, block('other'), { at: [1] })
    )
    remote(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 5 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'R', 'local'])
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'R'])
  })

  it('keeps a remote block inside nested containers both undos remove', () => {
    const editor = setup([block('a')])
    Transforms.insertNodes(
      editor,
      { type: 'quote', children: [block('outer')] },
      { at: [1] }
    )
    HistoryEditor.withNewBatch(editor, () =>
      Transforms.insertNodes(
        editor,
        { type: 'quote', children: [block('inner')] },
        { at: [1, 1] }
      )
    )
    remote(editor, () =>
      Transforms.insertNodes(editor, block('R'), { at: [1, 1, 1] })
    )
    editor.undo()
    editor.undo()
    assert.deepStrictEqual(editor.children[1], {
      type: 'quote',
      children: [{ type: 'quote', children: [block('R')] }],
    })
  })
})

describe('transforms with keepRemoteContent', () => {
  const apply = (doc: Descendant[], ops: Operation[]) => {
    const editor = createEditor()
    editor.normalizeNode = () => {}
    editor.children = JSON.parse(JSON.stringify(doc))
    Editor.withoutNormalizing(editor, () => ops.forEach(op => editor.apply(op)))
    return editor.children
  }

  const converges = (doc: Descendant[], a: Operation, b: Operation) => {
    for (const side of ['after', 'before'] as const) {
      const other = side === 'after' ? 'before' : 'after'
      const a2 = transformOperation(a, b, side, true)!
      const b2 = transformOperation(b, a, other, true)!
      assert.deepStrictEqual(apply(doc, [a, ...b2]), apply(doc, [b, ...a2]))
    }
  }

  const quote = (...children: Element[]): Element => ({
    type: 'quote',
    children,
  })

  it('keeps a merge at a different path from the saved insertion', () => {
    const insert: Operation = {
      type: 'insert_node',
      path: [0, 3],
      node: { text: 'x', bold: true },
    }
    const merge: Operation = {
      type: 'merge_node',
      path: [0, 1],
      position: 1,
      properties: {},
    }
    assert.deepStrictEqual(
      transformOperations([insert], [merge], 'before', true),
      [[{ ...insert, path: [0, 2] }], [merge]]
    )
  })

  it('converges for a removed block and text typed into it', () => {
    const doc = [block('a'), block('local')]
    converges(
      doc,
      { type: 'remove_node', path: [1], node: block('local') },
      { type: 'insert_text', path: [1, 0], offset: 2, text: 'R' }
    )
  })

  it('converges for a removed container and a block inserted into it', () => {
    const doc = [block('a'), quote(block('q1'), block('q2'))]
    converges(
      doc,
      { type: 'remove_node', path: [1], node: quote(block('q1'), block('q2')) },
      { type: 'insert_node', path: [1, 1], node: block('R') }
    )
  })

  it('converges for a removed container and a block inserted deeper', () => {
    const doc = [quote(block('x'), quote(block('y'), block('z')))]
    converges(
      doc,
      {
        type: 'remove_node',
        path: [0],
        node: quote(block('x'), quote(block('y'), block('z'))),
      },
      { type: 'insert_node', path: [0, 1, 1], node: block('R') }
    )
  })
})
