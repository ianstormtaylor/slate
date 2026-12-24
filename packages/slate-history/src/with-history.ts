import { Editor, Operation, Path, Transforms } from 'slate'

import { HistoryEditor } from './history-editor'
import { rebaseHistory } from './rebase'

/** @hidden @inline */
export interface WithHistoryOptions {
  /**
   * When `true`, undo and redo remove only what this editor added, and keep content that arrived without saving, such as edits from other users.
   * @defaultValue false
   */
  keepRemoteContent?: boolean
}

/**
 * Adds the `HistoryEditor` interface to an `Editor` instance and keeps track of each operation applied to it, so they can be undone and redone.
 *
 * If you are using TypeScript, you must extend Slate's CustomTypes to use this plugin. See https://docs.slatejs.org/concepts/11-typescript to learn how.
 *
 * The plugin also overrides `editor.setChildren`. Each `Transforms.setChildren` call starts its own undo batch, including normalization, and does not merge with typing before or after the external update. A deep-equal update creates no history entry.
 *
 * When used with `withReact`, `withHistory` should be applied inside, see example below.
 *
 * **Undo and content from other users**
 *
 * Operations applied with `HistoryEditor.withoutSaving`, such as edits from other users in a collaborative editor, are not undoable. When one of them lands inside content that a saved step added, `withHistory` has to decide what undoing that step does to it.
 *
 * By default, undoing a block you inserted removes the whole block, including any text other users typed inside it. Yjs and ProseMirror behave the same way.
 *
 * With `keepRemoteContent: true`, undo removes only what you added and keeps other users' text in place, like Google Docs. For example, with two editors on the same document:
 *
 * 1. Editor A types "Base line", presses Enter, and types "AAA".
 * 2. Editor B types "BBB" after "AAA".
 * 3. Editor A undoes twice. The document reads "Base lineBBB".
 *
 * Steps that split a block already work this way in both modes, because undoing a split merges the halves back together. The option changes what happens when a whole block was inserted, for example by `Transforms.insertNodes` or a paste. If editor A inserts a paragraph "AAA" and editor B types "BBB" at its end, undoing the insert removes "AAABBB" by default. With the option on, it leaves a paragraph with "BBB", and redo puts "AAA" back around it. The same holds for text inside inlines such as links, and for blocks other users add inside a container you inserted.
 *
 * Leave the option off when an undone block should disappear completely, for example in single-user editors or when inserted blocks are treated as one unit. Turn it on for collaborative editors where undo should never remove other people's work.
 *
 * @param options Type also exported as `WithHistoryOptions`
 *
 * @example
 * ```javascript
 * const [editor] = useState(() => withReact(withHistory(createEditor())))
 * ```
 */
export const withHistory = <T extends Editor>(
  editor: T,
  { keepRemoteContent = false }: WithHistoryOptions = {}
) => {
  const e = editor as T & HistoryEditor
  const { apply, normalize, setChildren } = e
  let isSettled = true
  let isReplaying = false
  let isNormalizingReplay = false
  e.history = { undos: [], redos: [] }

  e.redo = () => {
    const { history } = e
    const { redos } = history

    if (redos.length > 0) {
      const batch = redos[redos.length - 1]

      if (batch.selectionBefore) {
        Transforms.select(e, batch.selectionBefore)
      }

      try {
        HistoryEditor.withoutSaving(e, () => {
          Editor.withoutNormalizing(e, () => {
            isReplaying = true
            try {
              for (const op of batch.operations) {
                e.apply(op)
              }
            } finally {
              isReplaying = false
            }

            history.redos.pop()
            e.writeHistory('undos', batch)
            isNormalizingReplay = true
          })
        })
      } finally {
        isNormalizingReplay = false
      }
    }
  }

  e.undo = () => {
    const { history } = e
    const { undos } = history

    if (undos.length > 0) {
      const batch = undos[undos.length - 1]

      try {
        HistoryEditor.withoutSaving(e, () => {
          Editor.withoutNormalizing(e, () => {
            isReplaying = true
            try {
              const inverseOps = batch.operations
                .map(Operation.inverse)
                .reverse()

              for (const op of inverseOps) {
                e.apply(op)
              }
              if (batch.selectionBefore) {
                Transforms.select(e, batch.selectionBefore)
              }
            } finally {
              isReplaying = false
            }

            e.writeHistory('redos', batch)
            history.undos.pop()
            isNormalizingReplay = true
          })
        })
      } finally {
        isNormalizingReplay = false
      }
    }
  }

  e.apply = (op: Operation) => {
    const { operations, history } = e
    const { undos, redos } = history
    const oldestBatch = undos[0]
    const lastBatch = undos[undos.length - 1]
    const lastOp =
      lastBatch && lastBatch.operations[lastBatch.operations.length - 1]
    let save = HistoryEditor.isSaving(e)
    let merge = HistoryEditor.isMerging(e)

    if (save == null) {
      save = shouldSave(op, lastOp)
    }

    const split = save && HistoryEditor.isSplittingOnce(e)
    let newBatch: (typeof undos)[number] | undefined
    if (save) {
      // The last saved operation is usually at the end of the pending list.
      // Search backwards past any unsaved operations without rescanning the
      // entire prefix on every edit in a synchronous batch.
      if (
        lastBatch &&
        (merge == null || (!merge && !isSettled)) &&
        operations.lastIndexOf(lastOp) !== -1
      ) {
        merge = true
      } else if (merge == null) {
        merge = lastBatch != null && shouldMerge(op, lastOp)
      }

      if (split) {
        merge = false
        HistoryEditor.setSplittingOnce(e, undefined)
      }

      if (lastBatch && merge) {
        lastBatch.operations.push(op)
      } else {
        newBatch = {
          operations: [op],
          selectionBefore: e.selection,
        }
        e.writeHistory('undos', newBatch)
      }

      while (undos.length > 100) {
        undos.shift()
      }

      history.redos = []
    } else if (!isReplaying && op.type !== 'set_selection') {
      rebaseHistory(
        history,
        op,
        isNormalizingReplay ? 'before' : 'after',
        keepRemoteContent
      )
    }

    const wasSettled = isSettled
    const operationCount = operations.length
    isSettled = false
    try {
      apply(op)
    } catch (error) {
      if (save && operations.length === operationCount) {
        if (lastBatch && merge) {
          lastBatch.operations.pop()
        } else if (newBatch && undos[undos.length - 1] === newBatch) {
          undos.pop()
          if (oldestBatch && undos[0] !== oldestBatch) {
            undos.unshift(oldestBatch)
          }
        }
        history.redos = redos
        if (split) HistoryEditor.setSplittingOnce(e, true)
        isSettled = wasSettled
      }
      throw error
    }
  }

  e.normalize = options => {
    normalize(options)

    if (Editor.isNormalizing(e)) {
      isSettled = true
    }
  }

  e.setChildren = children => {
    const previous = e.history.undos[e.history.undos.length - 1]
    const count = previous?.operations.length
    HistoryEditor.withNewBatch(e, () => setChildren(children))
    const current = e.history.undos[e.history.undos.length - 1]
    if (current !== previous || current?.operations.length !== count) {
      HistoryEditor.setSplittingOnce(e, true)
    }
  }

  e.writeHistory = (stack: 'undos' | 'redos', batch: any) => {
    e.history[stack].push(batch)
  }

  return e
}

/**
 * Check whether to merge an operation into the previous operation.
 */

const shouldMerge = (op: Operation, prev: Operation | undefined): boolean => {
  if (
    prev &&
    op.type === 'insert_text' &&
    prev.type === 'insert_text' &&
    op.offset === prev.offset + prev.text.length &&
    Path.equals(op.path, prev.path)
  ) {
    return true
  }

  if (
    prev &&
    op.type === 'remove_text' &&
    prev.type === 'remove_text' &&
    op.offset + op.text.length === prev.offset &&
    Path.equals(op.path, prev.path)
  ) {
    return true
  }

  return false
}

/**
 * Check whether an operation needs to be saved to the history.
 */

const shouldSave = (op: Operation, prev: Operation | undefined): boolean => {
  if (op.type === 'set_selection') {
    return false
  }

  return true
}
