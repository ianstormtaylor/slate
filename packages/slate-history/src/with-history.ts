import { Editor, Operation, Path, Transforms } from 'slate'

import { HistoryEditor } from './history-editor'
import { rebaseHistory } from './rebase'

/**
 * The `withHistory` plugin keeps track of the operation history of a Slate
 * editor as operations are applied to it, using undo and redo stacks.
 *
 * If you are using TypeScript, you must extend Slate's CustomTypes to use
 * this plugin.
 *
 * See https://docs.slatejs.org/concepts/11-typescript to learn how.
 */

export const withHistory = <T extends Editor>(editor: T) => {
  const e = editor as T & HistoryEditor
  const { apply, normalize, setChildren } = e
  let isSettled = true
  let isReplaying = false
  e.history = { undos: [], redos: [] }

  e.redo = () => {
    const { history } = e
    const { redos } = history

    if (redos.length > 0) {
      const batch = redos[redos.length - 1]

      if (batch.selectionBefore) {
        Transforms.select(e, batch.selectionBefore)
      }

      isReplaying = true
      try {
        HistoryEditor.withoutSaving(e, () => {
          Editor.withoutNormalizing(e, () => {
            for (const op of batch.operations) {
              e.apply(op)
            }
          })
        })
      } finally {
        isReplaying = false
      }

      history.redos.pop()
      e.writeHistory('undos', batch)
    }
  }

  e.undo = () => {
    const { history } = e
    const { undos } = history

    if (undos.length > 0) {
      const batch = undos[undos.length - 1]

      isReplaying = true
      try {
        HistoryEditor.withoutSaving(e, () => {
          Editor.withoutNormalizing(e, () => {
            const inverseOps = batch.operations.map(Operation.inverse).reverse()

            for (const op of inverseOps) {
              e.apply(op)
            }
            if (batch.selectionBefore) {
              Transforms.select(e, batch.selectionBefore)
            }
          })
        })
      } finally {
        isReplaying = false
      }

      e.writeHistory('redos', batch)
      history.undos.pop()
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
    if (save) {
      if (merge == null) {
        if (lastBatch == null) {
          merge = false
        } else if (operations.includes(lastOp)) {
          merge = true
        } else {
          merge = shouldMerge(op, lastOp)
        }
      }

      if (!merge && !isSettled && lastBatch && operations.includes(lastOp)) {
        merge = true
      }

      if (split) {
        merge = false
        HistoryEditor.setSplittingOnce(e, undefined)
      }

      if (lastBatch && merge) {
        lastBatch.operations.push(op)
      } else {
        const batch = {
          operations: [op],
          selectionBefore: e.selection,
        }
        e.writeHistory('undos', batch)
      }

      while (undos.length > 100) {
        undos.shift()
      }

      history.redos = []
    } else if (!isReplaying && op.type !== 'set_selection') {
      rebaseHistory(history, op)
    }

    const wasSettled = isSettled
    const operationCount = operations.length
    isSettled = false
    try {
      apply(op)
    } catch (error) {
      // Record before apply so normalization can merge into this batch. Slate
      // appends the operation before normalizing, so a later normalization
      // error must leave the applied edit undoable.
      if (save && operations.length === operationCount) {
        if (lastBatch && merge) {
          lastBatch.operations.pop()
        } else {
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
