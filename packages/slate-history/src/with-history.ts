import { Editor, Operation, Path, Point, Range, Text, Transforms } from 'slate'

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

export interface WithHistoryOptions {
  keepRemoteContent?: boolean
}

export const withHistory = <T extends Editor>(
  editor: T,
  { keepRemoteContent = false }: WithHistoryOptions = {}
) => {
  const e = editor as T & HistoryEditor
  const { apply, insertText, normalize, setChildren } = e
  let isSettled = true
  let isReplaying = false
  let isNormalizingReplay = false
  let isTyping = false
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

    if (isTyping && op.type === 'insert_node') {
      TYPED_NODES.add(op)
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
        merge =
          lastBatch != null &&
          shouldMerge(
            op,
            lastBatch.operations,
            e.selection,
            lastBatch.selectionBefore
          )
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

  e.insertText = (text, options) => {
    const wasTyping = isTyping
    isTyping = true
    try {
      insertText(text, options)
    } finally {
      isTyping = wasTyping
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

const isCaretAt = (range: Range | null, point: Point): boolean =>
  range != null && Range.equals(range, { anchor: point, focus: point })

const TYPED_NODES: WeakSet<Operation> = new WeakSet()

const isCleanup = (op: Operation): boolean =>
  op.type === 'merge_node' ||
  (op.type === 'remove_node' && Text.isText(op.node) && op.node.text === '')

const getTypedTextEnd = (operations: Operation[]): Point | null => {
  let index = operations.length - 1
  while (index > 0 && isCleanup(operations[index])) index--

  const op = operations[index]
  let end: Point | null = null
  if (op?.type === 'insert_text') {
    end = { path: op.path, offset: op.offset + op.text.length }
  } else if (
    op?.type === 'insert_node' &&
    Text.isText(op.node) &&
    TYPED_NODES.has(op)
  ) {
    end = { path: op.path, offset: op.node.text.length }
  }

  for (const next of operations.slice(index + 1)) {
    end = end && Point.transform(end, next)
  }
  return end
}

/**
 * Check whether to merge an operation into the previous operations.
 */

const shouldMerge = (
  op: Operation,
  operations: Operation[],
  selection: Range | null,
  selectionBefore: Range | null
): boolean => {
  if (op.type === 'insert_text') {
    const end = getTypedTextEnd(operations)
    return end != null && Point.equals(end, op)
  }

  const prev = operations[operations.length - 1]

  if (
    prev &&
    op.type === 'remove_text' &&
    prev.type === 'remove_text' &&
    Path.equals(op.path, prev.path)
  ) {
    const continuesBackspace = op.offset + op.text.length === prev.offset
    const continuesDelete =
      op.offset === prev.offset &&
      isCaretAt(selection, op) &&
      isCaretAt(selectionBefore, op)
    return continuesBackspace || continuesDelete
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
