import assert from 'assert'
import { createEditor, Editor, Transforms } from 'slate'

const block = (text: string) => ({ children: [{ text }] })
const failure = new Error('plugin rejected the edit')
const reject = (): never => {
  throw failure
}

const setup = () => {
  const editor = createEditor()
  editor.children = [block('abc'), block('def'), block('ghi')]
  const point = { path: [0, 0], offset: 1 }
  editor.selection = { anchor: point, focus: point }
  return editor
}

const checkCleanup = (editor: Editor, edit: () => void) => {
  const path = Editor.pathRef(editor, [0])
  const point = Editor.pointRef(editor, Editor.start(editor, []))
  assert.throws(edit, error => error === failure)
  assert.strictEqual(Editor.pathRefs(editor).size, 1)
  assert.strictEqual(Editor.pointRefs(editor).size, 1)
  assert(Editor.pathRefs(editor).has(path))
  assert(Editor.pointRefs(editor).has(point))
  path.unref()
  point.unref()
}

describe('temporary refs during node and text transforms', () => {
  for (const insert of ['insertNodes', 'insertFragment'] as const) {
    it(`releases ${insert} paths when getSplitProperties throws`, () => {
      const editor = setup()
      const { getSplitProperties } = editor
      editor.getSplitProperties = reject
      checkCleanup(editor, () => Transforms[insert](editor, [block('x')]))
      editor.getSplitProperties = getSplitProperties
      editor.insertText('!')
      assert.strictEqual(Editor.string(editor, [0]), 'a!bc')
    })
  }

  it('releases all three fragment paths when insertion fails after splitting', () => {
    const editor = setup()
    const { apply } = editor
    editor.apply = op => {
      if (op.type === 'insert_node') reject()
      apply(op)
    }
    checkCleanup(editor, () => Transforms.insertFragment(editor, [block('x')]))
    assert(editor.operations.some(op => op.type === 'split_node'))
  })

  for (const [name, edit] of [
    ['delete', (e: Editor) => Transforms.delete(e)],
    ['insertNodes', (e: Editor) => Transforms.insertNodes(e, block('x'))],
    [
      'insertFragment',
      (e: Editor) => Transforms.insertFragment(e, [block('x')]),
    ],
    ['insertText', (e: Editor) => Transforms.insertText(e, 'x')],
    ['splitNodes', (e: Editor) => Transforms.splitNodes(e)],
    ['mergeNodes', (e: Editor) => Transforms.mergeNodes(e)],
  ] as const) {
    it(`releases ${name} refs when deleting a selection fails`, () => {
      const editor = setup()
      editor.selection = {
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [2, 0], offset: 2 },
      }
      editor.apply = reject
      checkCleanup(editor, () => edit(editor))
    })
  }

  it('releases the selection target when inserting text fails', () => {
    const editor = setup()
    editor.apply = reject
    checkCleanup(editor, () =>
      Transforms.insertText(editor, 'x', { select: true })
    )
  })

  it('releases the following block when deleting a hanging selection fails', () => {
    const editor = setup()
    editor.selection = {
      anchor: Editor.start(editor, [0]),
      focus: Editor.start(editor, [2]),
    }
    editor.apply = reject
    checkCleanup(editor, () => editor.deleteFragment())
  })

  it('releases the adjacent void path if removing an empty block fails', () => {
    const editor = setup()
    editor.children = [block(''), { ...block(''), void: true }]
    editor.isVoid = element => !!element.void
    const start = Editor.start(editor, [])
    editor.selection = { anchor: start, focus: start }
    editor.apply = reject
    checkCleanup(editor, () => editor.deleteForward('character'))
  })

  it('releases the preceding point when deleting a void backward fails', () => {
    const editor = setup()
    editor.children = [block('abc'), { ...block(''), void: true }]
    editor.isVoid = element => !!element.void
    const end = Editor.end(editor, [])
    editor.selection = { anchor: end, focus: end }
    editor.apply = reject
    checkCleanup(editor, () => editor.deleteBackward('character'))
  })

  it('releases the empty ancestor if a merge fails while moving a block', () => {
    const editor = setup()
    editor.children = [block('a'), { children: [block('b')] }]
    editor.apply = reject
    checkCleanup(editor, () =>
      Transforms.mergeNodes(editor, { at: Editor.start(editor, [1, 0]) })
    )
  })

  it('releases partially collected lift paths when match throws', () => {
    const editor = createEditor()
    editor.children = [{ children: [block('abc'), block('def'), block('ghi')] }]
    checkCleanup(editor, () =>
      Transforms.liftNodes(editor, {
        at: [],
        match: (_, path) => {
          if (path.length === 2 && path[1] === 2) reject()
          return path.length === 2
        },
      })
    )
    assert.strictEqual(editor.operations.length, 0)
  })

  it('releases unvisited removal paths when apply throws', () => {
    const editor = setup()
    editor.apply = reject
    checkCleanup(editor, () =>
      Transforms.removeNodes(editor, { at: Editor.range(editor, []) })
    )
  })

  it('releases partially collected removal paths when match throws', () => {
    const editor = setup()
    checkCleanup(editor, () =>
      Transforms.removeNodes(editor, {
        at: [],
        mode: 'highest',
        match: (_, path) => {
          if (path.length === 1 && path[0] === 1) reject()
          return path.length === 1
        },
      })
    )
  })
})
