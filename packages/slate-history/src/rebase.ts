import { Operation, Path, Point, Range } from 'slate'
import { History } from './history'

type Side = 'before' | 'after'

type Offset = { path: Path; offset: number }

const isChildOf = (path: Path, parent: Path) =>
  path.length === parent.length + 1 && Path.isParent(parent, path)

const mapPath = (path: Path, by: Operation): Path | null =>
  Path.transform(path, by)

const mapSlot = (path: Path, by: Operation): Path | null => {
  if (
    (by.type === 'remove_node' || by.type === 'merge_node') &&
    Path.equals(by.path, path)
  ) {
    return path
  }
  if (by.type === 'move_node' && Path.equals(by.path, path)) {
    return Path.transform(path, {
      type: 'insert_node',
      path: by.newPath,
      node: { text: '' },
    })
  }
  return mapPath(path, by)
}

const mapOffset = (
  { path, offset }: Offset,
  by: Operation,
  side: Side
): Offset | null => {
  if (by.type === 'set_selection' || by.type === 'set_node')
    return { path, offset }
  if (
    by.type === 'insert_node' ||
    by.type === 'remove_node' ||
    by.type === 'split_node' ||
    by.type === 'merge_node'
  ) {
    if (isChildOf(by.path, path)) {
      const index = by.path[by.path.length - 1]
      if (by.type === 'insert_node' || by.type === 'split_node') {
        const at = by.type === 'split_node' ? index + 1 : index
        if (at < offset || (at === offset && side === 'after')) offset++
      } else if (by.type === 'remove_node') {
        if (index < offset) offset--
      } else if (index < offset) {
        offset--
      } else if (index === offset) {
        return null
      }
      const mapped = mapPath(path, by)
      return mapped && { path: mapped, offset }
    }
  }
  if (by.type === 'move_node') {
    const from = isChildOf(by.path, path)
    const to = Path.transform(by.path, by)
    const into = to !== null && isChildOf(to, path)
    if (from || into) return null
  }
  const point = Point.transform({ path, offset }, by, {
    affinity: side === 'after' ? 'forward' : 'backward',
  })
  return point && { path: point.path, offset: point.offset }
}

const transformRemoveText = (
  op: Extract<Operation, { type: 'remove_text' }>,
  by: Operation
): Operation[] | null => {
  const end = op.offset + op.text.length
  if (by.type !== 'set_selection' && Path.equals(by.path, op.path)) {
    if (by.type === 'insert_text' && by.offset > op.offset && by.offset < end) {
      const split = by.offset - op.offset
      return [
        { ...op, text: op.text.slice(0, split) },
        {
          ...op,
          offset: op.offset + by.text.length,
          text: op.text.slice(split),
        },
      ]
    }
    if (by.type === 'remove_text') {
      const removedStart = by.offset
      const removedEnd = by.offset + by.text.length
      let text = ''
      for (let i = op.offset; i < end; i++) {
        if (i < removedStart || i >= removedEnd) text += op.text[i - op.offset]
      }
      if (!text) return []
      const offset =
        op.offset - Math.max(0, Math.min(op.offset, removedEnd) - removedStart)
      return [{ ...op, offset, text }]
    }
    if (
      by.type === 'split_node' &&
      by.position > op.offset &&
      by.position < end
    ) {
      const split = by.position - op.offset
      return [
        { ...op, text: op.text.slice(0, split) },
        {
          ...op,
          path: Path.next(op.path),
          offset: 0,
          text: op.text.slice(split),
        },
      ]
    }
  }
  const start = mapOffset({ path: op.path, offset: op.offset }, by, 'after')
  return start ? [{ ...op, path: start.path, offset: start.offset }] : []
}

const unchanged = (op: Operation, next: Operation) => {
  const a = op as Partial<Record<string, unknown>>
  const b = next as Partial<Record<string, unknown>>
  return (
    a.text === b.text &&
    a.offset === b.offset &&
    a.position === b.position &&
    (a.path === b.path || Path.equals(a.path as Path, b.path as Path)) &&
    (a.newPath === b.newPath ||
      Path.equals(a.newPath as Path, b.newPath as Path))
  )
}

export const transformOperation = (
  op: Operation,
  by: Operation,
  side: Side
): Operation[] | null => {
  const result = transform(op, by, side)
  if (result?.length === 1 && unchanged(op, result[0])) return [op]
  return result
}

const transform = (
  op: Operation,
  by: Operation,
  side: Side
): Operation[] | null => {
  switch (op.type) {
    case 'set_selection':
      return [op]
    case 'set_node':
    case 'remove_node': {
      const path = mapPath(op.path, by)
      return path ? [{ ...op, path }] : []
    }
    case 'insert_node': {
      if (
        by.type === 'insert_node' &&
        Path.equals(by.path, op.path) &&
        side === 'before'
      ) {
        return [op]
      }
      const path = mapSlot(op.path, by)
      return path ? [{ ...op, path }] : []
    }
    case 'move_node': {
      const path = mapPath(op.path, by)
      if (!path) return []
      const newPath = mapSlot(op.newPath, by)
      return newPath ? [{ ...op, path, newPath }] : null
    }
    case 'insert_text': {
      const at = mapOffset({ path: op.path, offset: op.offset }, by, side)
      return at ? [{ ...op, path: at.path, offset: at.offset }] : []
    }
    case 'remove_text':
      return transformRemoveText(op, by)
    case 'split_node': {
      if (!mapPath(op.path, by)) return []
      const at = mapOffset({ path: op.path, offset: op.position }, by, 'before')
      return at ? [{ ...op, path: at.path, position: at.offset }] : null
    }
    case 'merge_node': {
      const path = mapPath(op.path, by)
      if (!path) return null
      const previous = mapOffset(
        { path: Path.previous(op.path), offset: op.position },
        by,
        'after'
      )
      if (!previous || !Path.equals(previous.path, Path.previous(path))) {
        return null
      }
      return [{ ...op, path, position: previous.offset }]
    }
  }
}

const opposite = (side: Side): Side => (side === 'after' ? 'before' : 'after')

type TransformOperationsFrame = {
  operations: Operation[]
  operationIndex: number
  byPrefix: Operation[]
}

export const transformOperations = (
  operations: Operation[],
  by: Operation[],
  side: Side
): [Operation[], Operation[]] | null => {
  if (operations.length === 0 || by.length === 0) return [operations, by]

  const oppositeSide = opposite(side)
  const result: Operation[] = []
  const stack: TransformOperationsFrame[] = []
  let currentOperations = operations
  let operationIndex = 0
  let currentBy = by
  let byIndex = 0

  while (true) {
    if (
      operationIndex >= currentOperations.length ||
      byIndex >= currentBy.length
    ) {
      for (let i = operationIndex; i < currentOperations.length; i++) {
        result.push(currentOperations[i])
      }

      let remainingBy: Operation[]
      if (byIndex >= currentBy.length) {
        remainingBy = []
      } else if (byIndex === 0) {
        remainingBy = currentBy
      } else {
        remainingBy = currentBy.slice(byIndex)
      }

      if (stack.length === 0) {
        return [result, remainingBy]
      }

      const parent = stack.pop()!
      for (const op of remainingBy) {
        parent.byPrefix.push(op)
      }

      currentOperations = parent.operations
      operationIndex = parent.operationIndex
      currentBy = parent.byPrefix
      byIndex = 0
      continue
    }

    let currentOp = currentOperations[operationIndex]
    const nextBy: Operation[] = []
    let vanished = false
    let split = false

    for (let i = byIndex; i < currentBy.length; i++) {
      const byOperation = currentBy[i]
      const opResult = transformOperation(currentOp, byOperation, side)
      const byResult = transformOperation(byOperation, currentOp, oppositeSide)
      if (!opResult || !byResult) return null

      for (const op of byResult) {
        nextBy.push(op)
      }

      if (opResult.length === 0) {
        for (let j = i + 1; j < currentBy.length; j++) {
          nextBy.push(currentBy[j])
        }
        vanished = true
        break
      }

      if (opResult.length === 1) {
        currentOp = opResult[0]
      } else {
        stack.push({
          operations: currentOperations,
          operationIndex: operationIndex + 1,
          byPrefix: nextBy,
        })
        currentOperations = opResult
        operationIndex = 0
        byIndex = i + 1
        split = true
        break
      }
    }

    if (split) continue

    if (!vanished) {
      result.push(currentOp)
    }

    operationIndex++
    currentBy = nextBy
    byIndex = 0
  }
}

export const transformRange = (
  range: Range | null,
  ops: Operation[]
): Range | null => {
  let current = range
  for (const op of ops) {
    if (!current) return null
    current = Range.transform(current, op, { affinity: 'inward' })
  }
  return current
}

const same = (a: Operation[], b: Operation[]) =>
  a.length === b.length && a.every((op, index) => op === b[index])

const rebaseRedos = (redos: History['redos'], op: Operation) => {
  let unsaved: Operation[] = [op]
  for (let i = redos.length - 1; i >= 0 && unsaved.length; i--) {
    const batch = redos[i]
    if (batch.operations.length === 0) {
      batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
      continue
    }
    const result = transformOperations(batch.operations, unsaved, 'after')
    if (!result || !result[0].length) {
      redos.splice(0, i + 1)
      return
    }
    batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
    if (!same(result[0], batch.operations)) batch.operations = result[0]
    unsaved = result[1]
  }
}

const rebaseUndos = (undos: History['undos'], op: Operation) => {
  let unsaved: Operation[] = [op]
  for (let i = undos.length - 1; i >= 0 && unsaved.length; i--) {
    const batch = undos[i]
    if (batch.operations.length === 0) {
      batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
      continue
    }
    const inverse = batch.operations.map(Operation.inverse).reverse()
    const result = transformOperations(inverse, unsaved, 'after')
    if (!result) {
      unsaved = batch.operations.concat(unsaved)
      undos.splice(i, 1)
      continue
    }
    unsaved = result[1]
    if (!result[0].length) {
      undos.splice(i, 1)
      continue
    }
    if (!same(result[0], inverse)) {
      batch.operations = result[0].map(Operation.inverse).reverse()
    }
    batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
  }
}

export const rebaseHistory = (history: History, op: Operation) => {
  rebaseRedos(history.redos, op)
  rebaseUndos(history.undos, op)
}
