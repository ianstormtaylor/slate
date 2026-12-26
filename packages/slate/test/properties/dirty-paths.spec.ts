import assert from 'assert'
import * as fc from 'fast-check'
import { Descendant, Editor, Operation, Path, Transforms } from 'slate'
import { settings } from './checks'
import { Command, command, create, document, operationFor } from './generators'

const expectedDirtyPaths = (editor: Editor, operations: Operation[]) => {
  let paths: Path[] = []
  for (const operation of operations) {
    const next: Path[] = []
    const keys = new Set<string>()
    const add = (path: Path | null) => {
      if (path && !keys.has(path.join(','))) {
        keys.add(path.join(','))
        next.push(path)
      }
    }
    for (const path of paths) {
      add(
        Path.operationCanTransformPath(operation)
          ? Path.transform(path, operation)
          : path
      )
    }
    for (const path of editor.getDirtyPaths(operation)) add(path)
    paths = next
  }
  return paths
}

const assertSameDirtyPaths = (
  children: Descendant[],
  inputs: Command[],
  insertedBlocks = 0,
  prepare: (editor: Editor) => void = () => {}
) => {
  const editor = create(children)
  prepare(editor)
  const applied: Operation[] = []
  let seen: Path[] | undefined
  let batchDone = false
  let fixedBeforeNormalizing = false
  const { apply, shouldNormalize } = editor
  editor.apply = operation => {
    if (batchDone && !seen) fixedBeforeNormalizing = true
    apply(operation)
  }
  editor.shouldNormalize = options => {
    if (options.iteration === 0 && !seen) {
      seen = options.dirtyPaths.map(path => [...path])
    }
    return shouldNormalize(options)
  }
  Editor.withoutNormalizing(editor, () => {
    for (let i = 0; i < insertedBlocks; i++) {
      const operation: Operation = {
        type: 'insert_node',
        path: [i % 3],
        node: { type: 'paragraph', children: [{ text: `${i}` }] },
      }
      editor.apply(operation)
      applied.push(operation)
    }
    for (const input of inputs) {
      const operation = operationFor(editor, input)
      if (!operation || operation.type === 'set_selection') continue
      editor.apply(operation)
      applied.push(operation)
      assert.throws(() =>
        editor.apply({
          type: 'merge_node',
          path: [999],
          position: 0,
          properties: {},
        })
      )
    }
    batchDone = true
  })
  if (!applied.length || fixedBeforeNormalizing) return
  assert.deepStrictEqual(seen ?? [], expectedDirtyPaths(editor, applied))
}

describe('dirty paths', () => {
  it('keeps the dirty paths of a long batch when it inserts many nodes at once', () => {
    const block = (text: string): Descendant => ({
      type: 'paragraph',
      children: [{ text }],
    })
    const editor = create([block('one')])
    const operations: Operation[] = []
    const { apply, shouldNormalize } = editor
    let seen: Path[] | undefined
    editor.apply = operation => {
      operations.push(operation)
      apply(operation)
    }
    editor.shouldNormalize = options => {
      seen ??= options.dirtyPaths.map(path => [...path])
      return shouldNormalize(options)
    }

    Editor.withoutNormalizing(editor, () => {
      for (let i = 0; i < 40; i++) {
        Transforms.insertNodes(editor, block(`${i}`), { at: [0] })
      }
      Transforms.insertNodes(
        editor,
        Array.from({ length: 20 }, (_, i) => block(`many ${i}`)),
        { at: [5] }
      )
    })

    assert.deepStrictEqual(seen, expectedDirtyPaths(editor, operations))
  })

  it('keeps the same dirty paths, in the same order, across a batch', () => {
    fc.assert(
      fc.property(
        document,
        fc.array(command, { minLength: 1, maxLength: 30 }),
        (children, inputs) => assertSameDirtyPaths(children, inputs)
      ),
      settings
    )
  })

  it('keeps the same dirty paths across a long batch', () => {
    fc.assert(
      fc.property(
        document,
        fc.array(command, { minLength: 1, maxLength: 60 }),
        (children, inputs) => assertSameDirtyPaths(children, inputs, 20)
      ),
      settings
    )
  })

  it('keeps custom dirty paths that point past the end of the document', () => {
    fc.assert(
      fc.property(
        document,
        fc.array(command, { minLength: 1, maxLength: 60 }),
        (children, inputs) =>
          assertSameDirtyPaths(children, inputs, 20, editor => {
            const { getDirtyPaths } = editor
            editor.getDirtyPaths = operation => {
              const paths = getDirtyPaths(operation)
              return 'path' in operation
                ? [
                    ...operation.path.map((_, i) => [
                      ...operation.path.slice(0, i),
                      operation.path[i] + 3,
                      2,
                    ]),
                    ...paths,
                    [1000],
                    ...paths,
                  ]
                : paths
            }
          })
      ),
      settings
    )
  })
})
