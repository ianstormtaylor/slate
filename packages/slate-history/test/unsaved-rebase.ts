import assert from 'assert'
import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Node,
  Text,
  Transforms,
} from 'slate'
import { HistoryEditor, withHistory } from '..'

const block = (text: string): Element => ({
  type: 'paragraph',
  children: [{ text }],
})

const setup = (children: Descendant[]) => {
  const editor = withHistory(createEditor())
  editor.children = children
  return editor
}

const strings = (editor: Editor) =>
  editor.children.map(node => Node.string(node))

const remote = (editor: HistoryEditor, fn: () => void) => {
  HistoryEditor.withNewBatch(editor, () => {})
  HistoryEditor.withoutSaving(editor, fn)
}

const addBold = (editor: Editor, start: number, end: number) =>
  Transforms.setNodes(
    editor,
    { bold: true },
    {
      at: {
        anchor: { path: [0, 0], offset: start },
        focus: { path: [0, 0], offset: end },
      },
      match: Text.isText,
      split: true,
    }
  )

describe('undo after changes applied without saving', () => {
  it('undoes a move to the front after the last sibling is removed', () => {
    const editor = setup(['a', 'b', 'c'].map(block))
    Transforms.select(editor, Editor.end(editor, [2]))
    Transforms.moveNodes(editor, { at: [2], to: [0] })
    remote(editor, () => Transforms.removeNodes(editor, { at: [2] }))

    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'c'])
    assert.deepStrictEqual(
      editor.selection,
      Editor.range(editor, Editor.end(editor, [1]))
    )
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['c', 'a'])
  })

  it('redoes a move without crossing the sibling after a removed destination', () => {
    const editor = setup(['a', 'b', 'c', 'd'].map(block))
    Transforms.moveNodes(editor, { at: [0], to: [2] })
    editor.undo()
    remote(editor, () => Transforms.removeNodes(editor, { at: [2] }))

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['b', 'a', 'd'])
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'b', 'd'])
  })

  it('keeps a move inside its parent when its destination is deleted', () => {
    const editor = setup([
      { children: ['a', 'b', 'c'].map(block) },
      block('outside'),
    ])
    Transforms.moveNodes(editor, { at: [0, 0], to: [0, 2] })
    editor.undo()
    remote(editor, () => Transforms.removeNodes(editor, { at: [0, 2] }))

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['ba', 'outside'])
  })

  it('undoes a move to the front after the last two siblings merge', () => {
    const editor = setup(['a', 'b', 'c'].map(block))
    Transforms.moveNodes(editor, { at: [2], to: [0] })
    remote(editor, () => Transforms.mergeNodes(editor, { at: [2] }))

    editor.undo()
    assert.deepStrictEqual(strings(editor), ['ab', 'c'])
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['c', 'ab'])
  })

  it('redoes a move just after the merged sibling', () => {
    const editor = setup(['a', 'b', 'c', 'd'].map(block))
    Transforms.moveNodes(editor, { at: [0], to: [2] })
    editor.undo()
    remote(editor, () => Transforms.mergeNodes(editor, { at: [2] }))

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['bc', 'a', 'd'])
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'bc', 'd'])
  })

  it('shifts the destination when a sibling is inserted there', () => {
    const editor = setup(['a', 'b', 'c'].map(block))
    Transforms.moveNodes(editor, { at: [0], to: [1] })
    editor.undo()
    remote(editor, () =>
      Transforms.insertNodes(editor, block('x'), { at: [1] })
    )

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['x', 'b', 'a', 'c'])
  })

  it('keeps the destination when a later sibling is removed', () => {
    const editor = setup(['a', 'b', 'c'].map(block))
    Transforms.moveNodes(editor, { at: [0], to: [1] })
    editor.undo()
    remote(editor, () => Transforms.removeNodes(editor, { at: [2] }))

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['b', 'a'])
  })

  it('keeps the insertion slot when moving into a different parent', () => {
    const editor = setup([block('a'), { children: ['b', 'c', 'd'].map(block) }])
    Transforms.moveNodes(editor, { at: [0], to: [1, 1] })
    editor.undo()
    remote(editor, () => Transforms.removeNodes(editor, { at: [1, 1] }))

    editor.redo()
    assert.deepStrictEqual(editor.children, [
      { children: ['b', 'a', 'd'].map(block) },
    ])
  })

  it('does not shift a backward move past the preceding sibling', () => {
    const editor = setup(['a', 'b', 'c'].map(block))
    Transforms.moveNodes(editor, { at: [2], to: [1] })
    editor.undo()
    remote(editor, () => Transforms.removeNodes(editor, { at: [1] }))

    editor.redo()
    assert.deepStrictEqual(strings(editor), ['a', 'c'])
  })

  it('reverts typing after a block is inserted above it', () => {
    const editor = setup([block('typed: ')])
    Transforms.select(editor, { path: [0, 0], offset: 7 })
    editor.insertText('abc')
    remote(editor, () =>
      Transforms.insertNodes(editor, block('streamed'), { at: [0] })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['streamed', 'typed: '])
    assert.deepStrictEqual(editor.selection?.anchor, {
      path: [1, 0],
      offset: 7,
    })
  })

  it('reverts typing after text is inserted before it in the same text', () => {
    const editor = setup([block('hello')])
    Transforms.select(editor, { path: [0, 0], offset: 5 })
    editor.insertText('abc')
    remote(editor, () =>
      Transforms.insertText(editor, 'X', { at: { path: [0, 0], offset: 0 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['Xhello'])
  })

  it('keeps text inserted inside the typed text', () => {
    const editor = setup([block('hello')])
    Transforms.select(editor, { path: [0, 0], offset: 5 })
    editor.insertText('abc')
    remote(editor, () =>
      Transforms.insertText(editor, 'Z', { at: { path: [0, 0], offset: 6 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['helloZ'])
  })

  it('reverts only the typed text that is left after a removal', () => {
    const editor = setup([block('hello')])
    Transforms.select(editor, { path: [0, 0], offset: 5 })
    editor.insertText('abc')
    remote(editor, () =>
      Transforms.delete(editor, {
        at: {
          anchor: { path: [0, 0], offset: 6 },
          focus: { path: [0, 0], offset: 7 },
        },
      })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['hello'])
  })

  it('drops an undo step whose block was removed', () => {
    const editor = setup([block('one'), block('two')])
    Transforms.select(editor, { path: [1, 0], offset: 3 })
    editor.insertText('!')
    remote(editor, () => Transforms.removeNodes(editor, { at: [1] }))
    assert.strictEqual(editor.history.undos.length, 0)
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['one'])
  })

  it('reverts a split after a block is inserted above it', () => {
    const editor = setup([block('hello')])
    Transforms.select(editor, { path: [0, 0], offset: 2 })
    editor.insertBreak()
    remote(editor, () =>
      Transforms.insertNodes(editor, block('top'), { at: [0] })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['top', 'hello'])
  })

  it('keeps earlier typing undoable when a remote edit rejoins the first split', () => {
    const editor = setup([block('abcd'), block('keep')])
    Transforms.insertText(editor, '!', { at: Editor.end(editor, [1]) })
    Transforms.select(editor, { path: [0, 0], offset: 2 })
    HistoryEditor.withNewBatch(editor, () => editor.insertBreak())

    remote(editor, () => editor.deleteBackward('character'))

    assert.deepStrictEqual(strings(editor), ['abcd', 'keep!'])
    assert.strictEqual(editor.history.undos.length, 1)
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['abcd', 'keep'])
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['abcd', 'keep!'])
  })

  it('drops a split when its right half moves ahead of the first block', () => {
    const editor = setup([block('keep'), block('abcd')])
    Transforms.select(editor, { path: [1, 0], offset: 2 })
    editor.insertBreak()

    remote(editor, () => Transforms.moveNodes(editor, { at: [2], to: [0] }))

    assert.strictEqual(editor.history.undos.length, 0)
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['cd', 'keep', 'ab'])
  })

  it('discards a pending redo when the first two blocks have already merged', () => {
    const editor = setup([block('ab'), block('cd')])
    Transforms.mergeNodes(editor, { at: [1] })
    editor.undo()
    assert.strictEqual(editor.history.redos.length, 1)

    remote(editor, () => Transforms.mergeNodes(editor, { at: [1] }))

    assert.strictEqual(editor.history.redos.length, 0)
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['abcd'])
  })

  it('reverts two steps in different blocks after an insert above both', () => {
    const editor = setup([block('a'), block('b')])
    Transforms.select(editor, { path: [0, 0], offset: 1 })
    editor.insertText('1')
    HistoryEditor.withNewBatch(editor, () => {})
    Transforms.select(editor, { path: [1, 0], offset: 1 })
    editor.insertText('2')
    remote(editor, () =>
      Transforms.insertNodes(editor, block('top'), { at: [0] })
    )
    editor.undo()
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['top', 'a', 'b'])
  })

  it('redoes in the right block after an insert above it', () => {
    const editor = setup([block('a')])
    Transforms.select(editor, { path: [0, 0], offset: 1 })
    editor.insertText('bc')
    editor.undo()
    remote(editor, () =>
      Transforms.insertNodes(editor, block('top'), { at: [0] })
    )
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['top', 'abc'])
  })

  for (const keepRemoteContent of [false, true]) {
    it(`keeps a block moved into a new column when its old column is removed, with keepRemoteContent ${keepRemoteContent}`, () => {
      const editor = withHistory(createEditor(), { keepRemoteContent })
      editor.children = [{ children: ['a', 'b'].map(block) }, block('c')]
      Transforms.insertText(editor, '!', { at: Editor.end(editor, [1]) })
      HistoryEditor.withNewBatch(editor, () =>
        Editor.withoutNormalizing(editor, () => {
          Transforms.insertNodes(editor, { children: [] }, { at: [2] })
          Transforms.moveNodes(editor, { at: [0, 0], to: [2, 0] })
        })
      )
      remote(editor, () => Transforms.removeNodes(editor, { at: [0] }))
      assert.deepStrictEqual(strings(editor), ['c!', 'a'])

      editor.undo()
      assert.deepStrictEqual(strings(editor), ['c', 'a'])
      assert.strictEqual(editor.history.undos.length, 0)
      editor.redo()
      assert.deepStrictEqual(strings(editor), ['c!', 'a'])
    })
  }

  describe('undo of a move into another column', () => {
    const setupColumns = () =>
      setup([{ children: ['a', 'b'].map(block) }, block('c')])

    it('removes the new column after the moved block is removed', () => {
      const editor = setupColumns()
      Editor.withoutNormalizing(editor, () => {
        Transforms.insertNodes(editor, { children: [] }, { at: [2] })
        Transforms.moveNodes(editor, { at: [0, 0], to: [2, 0] })
      })
      remote(editor, () => Transforms.removeNodes(editor, { at: [2, 0] }))

      editor.undo()
      assert.deepStrictEqual(strings(editor), ['b', 'c'])
    })

    it('removes another inserted block after the old column is removed', () => {
      const editor = setupColumns()
      Transforms.insertNodes(editor, block('new'), { at: [1] })
      Transforms.moveNodes(editor, { at: [0, 0], to: [3] })
      remote(editor, () => Transforms.removeNodes(editor, { at: [0] }))
      assert.deepStrictEqual(strings(editor), ['new', 'c', 'a'])

      editor.undo()
      assert.deepStrictEqual(strings(editor), ['c', 'a'])
    })

    it('restores the properties of the new column after the old one is removed', () => {
      const editor = setup([
        { children: ['a', 'b'].map(block) },
        { children: [block('c')] },
      ])
      Transforms.setNodes(editor, { wide: true } as Partial<Element>, {
        at: [1],
      })
      Transforms.moveNodes(editor, { at: [0, 0], to: [1, 0] })
      remote(editor, () => Transforms.removeNodes(editor, { at: [0] }))

      editor.undo()
      assert.deepStrictEqual(editor.children, [
        { children: ['a', 'c'].map(block) },
      ])
    })
  })

  it('does not change history while undoing and redoing', () => {
    const editor = setup([block('a')])
    Transforms.select(editor, { path: [0, 0], offset: 1 })
    editor.insertText('b')
    HistoryEditor.withNewBatch(editor, () => {})
    editor.insertText('c')
    editor.undo()
    editor.undo()
    editor.redo()
    editor.redo()
    assert.deepStrictEqual(strings(editor), ['abc'])
    editor.undo()
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a'])
  })
})

describe('undo after random changes applied without saving', () => {
  const random = (seed: number) => () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }

  for (let seed = 1; seed <= 1000; seed++) {
    it(`removes only local edits, seed ${seed}`, () => {
      const next = random(seed)
      const pick = (n: number) => Math.floor(next() * n)
      const editor = setup([block('aa'), block('bb'), block('cc')])
      let remoteBlocks = 0
      let remoteChars = 0
      const point = () => {
        const index = pick(editor.children.length)
        const text = Node.string(editor.children[index])
        return { path: [index, 0], offset: pick(text.length + 1) }
      }
      for (let step = 0; step < 20; step++) {
        const kind = pick(4)
        if (kind === 0) {
          HistoryEditor.withNewBatch(editor, () => {
            Transforms.select(editor, point())
            editor.insertText('L')
          })
        } else if (kind === 1) {
          HistoryEditor.withNewBatch(editor, () => {
            Transforms.select(editor, point())
            editor.insertBreak()
          })
        } else if (kind === 2) {
          remote(editor, () =>
            Transforms.insertNodes(editor, block('R'), {
              at: [pick(editor.children.length + 1)],
            })
          )
          remoteBlocks++
          remoteChars++
        } else {
          remote(editor, () =>
            Transforms.insertText(editor, 'R', { at: point() })
          )
          remoteChars++
        }
      }
      while (editor.history.undos.length) editor.undo()
      const text = strings(editor).join('')
      assert.ok(!text.includes('L'), JSON.stringify(strings(editor)))
      assert.strictEqual(text.split('R').length - 1, remoteChars)
      assert.ok(editor.children.length >= 3 + remoteBlocks)
    })
  }
})

describe('merging after changes applied without saving', () => {
  it('keeps the same operation objects when an unsaved change does not move them', () => {
    const editor = setup([block('a'), block('b')])
    Transforms.select(editor, { path: [0, 0], offset: 1 })
    editor.insertText('x')
    const [op] = editor.history.undos[0].operations
    HistoryEditor.withoutSaving(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 1 } })
    )
    assert.strictEqual(editor.history.undos[0].operations[0], op)
  })

  it('keeps typing in one step when an unsaved change lands elsewhere in the same tick', () => {
    const editor = setup([block('a'), block('b')])
    Transforms.select(editor, { path: [0, 0], offset: 1 })
    editor.insertText('x')
    HistoryEditor.withoutSaving(editor, () =>
      Transforms.insertText(editor, 'R', { at: { path: [1, 0], offset: 1 } })
    )
    editor.insertText('y')
    assert.strictEqual(editor.history.undos.length, 1)
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['a', 'bR'])
  })
})

describe('normalization after undo and redo', () => {
  const unnormalized = (): Descendant[] => [
    { type: 'paragraph', children: [{ text: 'abc' }, { text: '' }] },
  ]

  it('redoes after normalization removes a node the undo restored', () => {
    const editor = setup(unnormalized())
    Transforms.mergeNodes(editor, { at: [0, 1] })
    editor.undo()
    assert.doesNotThrow(() => editor.redo())
    assert.deepStrictEqual(editor.children, [
      { type: 'paragraph', children: [{ text: 'abc' }] },
    ])
  })

  it('drops redo steps that depend on a node normalization removed', () => {
    const editor = setup(unnormalized())
    Transforms.mergeNodes(editor, { at: [0, 1] })
    HistoryEditor.withNewBatch(editor, () =>
      Transforms.insertText(editor, 'x', { at: { path: [0, 0], offset: 3 } })
    )
    editor.undo()
    editor.undo()
    assert.doesNotThrow(() => {
      editor.redo()
      editor.redo()
    })
    assert.deepStrictEqual(strings(editor), ['abc'])
    assert.strictEqual(editor.history.redos.length, 0)
  })

  it('undoes after normalization removes a node the redo emptied', () => {
    const editor = setup([
      { type: 'paragraph', children: [{ text: 'abcx', bold: true }] },
    ])
    Transforms.delete(editor, {
      at: {
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 4 },
      },
    })
    editor.undo()
    remote(editor, () =>
      Transforms.setNodes(
        editor,
        { bold: undefined },
        {
          at: {
            anchor: { path: [0, 0], offset: 0 },
            focus: { path: [0, 0], offset: 1 },
          },
          match: Text.isText,
          split: true,
        }
      )
    )
    editor.redo()
    assert.doesNotThrow(() => editor.undo())
    assert.deepStrictEqual(editor.children, [
      {
        type: 'paragraph',
        children: [{ text: 'a' }, { text: 'bcx', bold: true }],
      },
    ])
  })

  it('keeps history ahead of a node a trailing-paragraph normalizer appends', () => {
    const editor = setup([block('a'), block('')])
    const { normalizeNode } = editor
    editor.normalizeNode = (entry, options) => {
      const [node, path] = entry
      if (path.length === 0 && Editor.isEditor(node)) {
        const last = node.children[node.children.length - 1]
        if (!last || Node.string(last) !== '') {
          Transforms.insertNodes(editor, block(''), {
            at: [node.children.length],
          })
          return
        }
      }
      normalizeNode(entry, options)
    }
    Transforms.moveNodes(editor, { at: [1], to: [1] })
    remote(editor, () => Transforms.moveNodes(editor, { at: [1], to: [0] }))
    Transforms.removeNodes(editor, { at: [1] })
    remote(editor, () => Transforms.removeNodes(editor, { at: [1] }))
    editor.undo()
    assert.doesNotThrow(() => editor.undo())
    assert.deepStrictEqual(strings(editor), ['', 'a', ''])
  })

  for (const [name, text, typed, start, end] of [
    ['all of it', 'Hello ', 'world', 6, 11],
    ['part of it', 'Hello ', 'world', 7, 9],
    ['all of it, between other text', 'Hello world', 'brave ', 6, 12],
  ] as const) {
    it(`redoes typed text after a remote edit bolds ${name}`, () => {
      const editor = setup([block(text)])
      Transforms.select(editor, { path: [0, 0], offset: 6 })
      editor.insertText(typed)
      remote(editor, () => addBold(editor, start, end))
      const { children } = editor

      editor.undo()
      assert.deepStrictEqual(editor.children, [block(text)])
      editor.redo()
      assert.deepStrictEqual(editor.children, children)
    })
  }

  it('restores replaced text after a remote edit bolds part of the new text', () => {
    const editor = setup([block('Draft')])
    Transforms.select(editor, [0])
    editor.insertText('Final')
    HistoryEditor.withNewBatch(editor, () => editor.insertText(' plan'))
    remote(editor, () => addBold(editor, 0, 5))
    const { children } = editor

    editor.undo()
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['Draft'])
    editor.redo()
    editor.redo()
    assert.deepStrictEqual(editor.children, children)
  })

  it('undoes a break after the new paragraph is split remotely', () => {
    const editor = setup([block('abcd')])
    Transforms.select(editor, { path: [0, 0], offset: 2 })
    editor.insertBreak()
    remote(editor, () =>
      Transforms.splitNodes(editor, { at: { path: [1, 0], offset: 1 } })
    )
    editor.undo()
    assert.deepStrictEqual(strings(editor), ['abc', 'd'])
  })
})
