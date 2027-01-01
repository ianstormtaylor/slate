import {
  Ancestor,
  createEditor,
  Descendant,
  Element,
  Node,
  Operation,
  Path,
  Point,
  Range,
} from 'slate'
import { History } from './history'

type Side = 'before' | 'after'

type Offset = { path: Path; offset: number }

const isChildOf = (path: Path, parent: Path) =>
  path.length === parent.length + 1 && Path.isParent(parent, path)

const mapPath = (path: Path, by: Operation): Path | null =>
  Path.transform(path, by)

const mapSlot = (path: Path, by: Operation, side: Side): Path | null => {
  if (
    by.type === 'insert_node' &&
    side === 'before' &&
    Path.equals(by.path, path)
  ) {
    return path
  }
  if (
    by.type === 'split_node' &&
    side === 'before' &&
    isChildOf(path, by.path) &&
    path[path.length - 1] === by.position
  ) {
    return path
  }
  if (
    (by.type === 'remove_node' ||
      by.type === 'merge_node' ||
      by.type === 'split_node') &&
    Path.equals(by.path, path)
  ) {
    return path
  }
  if (by.type === 'move_node') {
    if (Path.isAncestor(by.path, path)) return mapPath(path, by)
    const removed = mapSlot(path, removal(by.path), side)
    return removed && mapSlot(removed, insertion(destination(by)), side)
  }
  return mapPath(path, by)
}

const removal = (path: Path): Operation => ({
  type: 'remove_node',
  path,
  node: { text: '' },
})

const destination = (op: Extract<Operation, { type: 'move_node' }>): Path =>
  Path.transform(op.path, op)!

const toNewPath = (path: Path, dest: Path): Path => {
  const depth = path.length - 1
  if (
    dest.length > path.length &&
    Path.equals(dest.slice(0, depth), path.slice(0, depth)) &&
    dest[depth] >= path[depth]
  ) {
    const copy = dest.slice()
    copy[depth] += 1
    return copy
  }
  return dest
}

const outsideEffects = (
  by: Operation,
  moved: Path,
  side: Side
): Operation[] | null => {
  if (by.type !== 'move_node') {
    return transform(by, removal(moved), opposite(side))
  }
  const sourceInside = Path.isAncestor(moved, by.path)
  const movedAfterSource = sourceInside
    ? moved
    : Path.transform(moved, removal(by.path))
  const dest = destination(by)
  const destInside =
    movedAfterSource !== null && Path.isAncestor(movedAfterSource, dest)
  if (sourceInside && destInside) return []
  if (sourceInside) {
    const at =
      movedAfterSource && Path.transform(dest, removal(movedAfterSource))
    return at ? [insertion(at)] : null
  }
  if (destInside) {
    const at = Path.transform(by.path, removal(moved))
    return at ? [removal(at)] : null
  }
  return transform(by, removal(moved), opposite(side))
}

const moveBothHalves = (
  op: Extract<Operation, { type: 'move_node' }>
): Operation[] => {
  const dest = destination(op)
  const right = Path.next(op.path)
  const rightDest = Path.transform(dest, insertion(op.path))!
  const first: Operation = {
    type: 'move_node',
    path: right,
    newPath: toNewPath(right, rightDest),
  }
  const left = Path.transform(op.path, first)!
  return [
    first,
    { type: 'move_node', path: left, newPath: toNewPath(left, dest) },
  ]
}

const insertion = (path: Path): Operation => ({
  type: 'insert_node',
  path,
  node: { text: '' },
})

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
      if (by.type === 'split_node') {
        if (index < offset) offset++
      } else if (by.type === 'insert_node') {
        if (index < offset || (index === offset && side === 'after')) offset++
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
  if (
    by.type === 'move_node' &&
    !Path.isAncestor(by.path, path) &&
    !Path.equals(by.path, path)
  ) {
    const removed = mapOffset({ path, offset }, removal(by.path), side)
    return removed && mapOffset(removed, insertion(destination(by)), side)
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
      Path.equals(a.newPath as Path, b.newPath as Path)) &&
    a.properties === b.properties &&
    a.newProperties === b.newProperties &&
    a.node === b.node
  )
}

const setChanges = (
  by: Extract<Operation, { type: 'set_node' }>
): Record<string, unknown> => {
  const changes: Record<string, unknown> = {}
  for (const key in by.properties) {
    if (!Object.hasOwn(by.newProperties, key)) changes[key] = undefined
  }
  return { ...changes, ...by.newProperties }
}

const withProperties = (
  properties: Record<string, unknown>,
  changes: Record<string, unknown>
) => {
  const next: Record<string, unknown> = { ...properties }
  for (const key in changes) {
    if (changes[key] == null) delete next[key]
    else next[key] = changes[key]
  }
  return next
}

const transformSetNode = (
  op: Extract<Operation, { type: 'set_node' }>,
  by: Extract<Operation, { type: 'set_node' }>,
  side: Side
): Operation[] => {
  const properties: Record<string, unknown> = { ...op.properties }
  const newProperties: Record<string, unknown> = { ...op.newProperties }
  const changes = setChanges(by)
  for (const key in changes) {
    if (!(key in op.properties) && !(key in op.newProperties)) continue
    if (side === 'after') properties[key] = changes[key]
    else {
      delete properties[key]
      delete newProperties[key]
    }
  }
  if (
    Object.keys(properties).length === 0 &&
    Object.keys(newProperties).length === 0
  ) {
    return []
  }
  return [{ ...op, properties, newProperties }]
}

const updatePayload = (node: Node, path: Path, by: Operation): Node => {
  if (by.type === 'set_selection') return node
  const inside =
    Path.isAncestor(path, by.path) ||
    (Path.equals(path, by.path) &&
      (by.type === 'insert_text' ||
        by.type === 'remove_text' ||
        by.type === 'set_node'))
  if (!inside) return node
  let local: Operation
  const relative = (p: Path) => [0, ...p.slice(path.length)]
  if (by.type === 'move_node') {
    const dest = destination(by)
    const after = Path.transform(path, removal(by.path))
    const destInside = after !== null && Path.isAncestor(after, dest)
    if (!destInside) {
      local = {
        type: 'remove_node',
        path: relative(by.path),
        node: { text: '' },
      }
    } else {
      local = { ...by, path: relative(by.path), newPath: relative(by.newPath) }
    }
  } else {
    local = { ...by, path: relative(by.path) } as Operation
  }
  const editor = createEditor()
  editor.normalizeNode = () => {}
  editor.children = [node as Descendant]
  try {
    editor.apply(local)
  } catch {
    return node
  }
  return editor.children[0]
}

const splitPayload = (
  node: Node,
  by: Extract<Operation, { type: 'split_node' }>
): [Node, Node] => {
  const editor = createEditor()
  editor.normalizeNode = () => {}
  editor.children = [node as Descendant]
  editor.apply({ ...by, path: [0] })
  return [editor.children[0], editor.children[1]]
}

const isTextEdit = (op: Operation) =>
  op.type === 'insert_text' || op.type === 'remove_text'

const insertedInside = (
  removed: Extract<Operation, { type: 'remove_node' }>,
  by: Operation
): Path | null =>
  (by.type === 'insert_text' && Path.equals(removed.path, by.path)) ||
  ((by.type === 'insert_text' || by.type === 'insert_node') &&
    Path.isAncestor(removed.path, by.path))
    ? by.path.slice(removed.path.length)
    : null

const removeAroundInserted = (
  op: Extract<Operation, { type: 'remove_node' }>,
  by: Extract<Operation, { type: 'insert_text' | 'insert_node' }>,
  chain: Path
): Operation[] => {
  const node = updatePayload(op.node, op.path, by) as Ancestor
  const ops: Operation[] = []
  if (by.type === 'insert_text') {
    const { text } = Node.get(node, chain) as { text: string }
    const end = by.offset + by.text.length
    if (end < text.length) {
      ops.push({
        type: 'remove_text',
        path: by.path,
        offset: end,
        text: text.slice(end),
      })
    }
    if (by.offset > 0) {
      ops.push({
        type: 'remove_text',
        path: by.path,
        offset: 0,
        text: text.slice(0, by.offset),
      })
    }
  }
  for (let depth = chain.length - 1; depth >= 0; depth--) {
    const parent = chain.slice(0, depth)
    const { children } = Node.get(node, parent) as Ancestor
    for (let index = children.length - 1; index >= 0; index--) {
      if (index === chain[depth]) continue
      ops.push({
        type: 'remove_node',
        path: op.path.concat(parent, index),
        node: children[index],
      })
    }
  }
  return ops
}

const shellAround = (
  op: Extract<Operation, { type: 'insert_text' | 'insert_node' }>,
  by: Extract<Operation, { type: 'remove_node' }>,
  chain: Path
): Operation => {
  const build = (node: Node, depth: number): Node => {
    if (op.type === 'insert_node' && depth === chain.length - 1) {
      return { ...(node as Element), children: [op.node as Descendant] }
    }
    if (op.type === 'insert_text' && depth === chain.length) {
      return { ...node, text: op.text } as Node
    }
    const child = (node as Ancestor).children[chain[depth]]
    return {
      ...(node as Element),
      children: [build(child, depth + 1) as Descendant],
    }
  }
  return { type: 'insert_node', path: by.path, node: build(by.node, 0) }
}

export const transformOperation = (
  op: Operation,
  by: Operation,
  side: Side,
  keep = false
): Operation[] | null => {
  if (
    isTextEdit(op) &&
    (isTextEdit(by) || by.type === 'set_node') &&
    !Path.equals(op.path, by.path)
  ) {
    return [op]
  }
  if (keep && op.type === 'remove_node') {
    const chain = insertedInside(op, by)
    if (chain) {
      return removeAroundInserted(
        op,
        by as Extract<Operation, { type: 'insert_text' | 'insert_node' }>,
        chain
      )
    }
  }
  if (
    keep &&
    by.type === 'remove_node' &&
    (op.type === 'insert_text' || op.type === 'insert_node')
  ) {
    const chain = insertedInside(by, op)
    if (chain) return [shellAround(op, by, chain)]
  }
  const result = transform(op, by, side)
  if (result?.length === 1 && unchanged(op, result[0])) return [op]
  return result
}

const transform = (
  op: Operation,
  by: Operation,
  side: Side
): Operation[] | null => {
  if (by.type === 'move_node' && Path.equals(by.path, by.newPath)) return [op]
  if (op.type === 'move_node' && Path.equals(op.path, op.newPath)) {
    const path = mapPath(op.path, by)
    return path ? [{ ...op, path, newPath: path }] : []
  }
  switch (op.type) {
    case 'set_selection':
      return [op]
    case 'set_node': {
      if (by.type === 'merge_node' && Path.equals(by.path, op.path)) return []
      if (by.type === 'split_node' && Path.equals(by.path, op.path)) {
        return [op, { ...op, path: Path.next(op.path) }]
      }
      if (by.type === 'set_node' && Path.equals(by.path, op.path)) {
        return transformSetNode(op, by, side)
      }
      const path = mapPath(op.path, by)
      return path ? [{ ...op, path }] : []
    }
    case 'remove_node': {
      if (by.type === 'split_node' && Path.equals(by.path, op.path)) {
        const [left, right] = splitPayload(op.node, by)
        return [
          { ...op, path: Path.next(op.path), node: right },
          { ...op, node: left },
        ]
      }
      if (
        by.type === 'move_node' &&
        !Path.isAncestor(op.path, by.path) &&
        Path.isAncestor(op.path, by.newPath)
      ) {
        return [Operation.inverse(by), op]
      }
      if (
        by.type === 'merge_node' &&
        (Path.equals(Path.previous(by.path), op.path) ||
          Path.equals(by.path, op.path))
      ) {
        return [
          {
            type: 'split_node',
            path: Path.previous(by.path),
            position: by.position,
            properties: by.properties,
          },
          op,
        ]
      }
      const path = mapPath(op.path, by)
      if (!path) return []
      const node = updatePayload(op.node, op.path, by)
      const removed: Operation[] = [{ ...op, path, node }]
      if (by.type === 'move_node' && Path.isAncestor(op.path, by.path)) {
        const dest = destination(by)
        const after = Path.transform(op.path, removal(by.path))
        if (after && !Path.isAncestor(after, dest)) {
          const moved = Node.get({ children: [op.node] } as unknown as Node, [
            0,
            ...by.path.slice(op.path.length),
          ])
          const at = Path.transform(dest, removal(path))
          if (at) removed.push({ type: 'remove_node', path: at, node: moved })
        }
      }
      return removed
    }
    case 'insert_node': {
      const path = mapSlot(op.path, by, side)
      return path ? [{ ...op, path }] : []
    }
    case 'move_node': {
      if (by.type === 'move_node' && Path.equals(by.path, op.path)) {
        if (side === 'before') return []
        const path = destination(by)
        return [{ ...op, path, newPath: toNewPath(path, destination(op)) }]
      }
      if (by.type === 'split_node' && Path.equals(by.path, op.path)) {
        return moveBothHalves(op)
      }
      const path = mapPath(op.path, by)
      if (!path) return []
      if (by.type === 'remove_node' && Path.isAncestor(by.path, op.newPath)) {
        return []
      }
      const effects = outsideEffects(by, op.path, side)
      if (!effects) return null
      let dest: Path | null = destination(op)
      for (const next of effects) {
        dest = dest && mapSlot(dest, next, side)
      }
      return dest ? [{ ...op, path, newPath: toNewPath(path, dest) }] : null
    }
    case 'insert_text': {
      const at = mapOffset({ path: op.path, offset: op.offset }, by, side)
      return at ? [{ ...op, path: at.path, offset: at.offset }] : []
    }
    case 'remove_text':
      return transformRemoveText(op, by)
    case 'split_node': {
      if (!mapPath(op.path, by)) return []
      const at = mapOffset({ path: op.path, offset: op.position }, by, side)
      if (!at) return null
      const properties =
        by.type === 'set_node' && Path.equals(by.path, op.path)
          ? withProperties(op.properties, setChanges(by))
          : op.properties
      return [{ ...op, path: at.path, position: at.offset, properties }]
    }
    case 'merge_node': {
      if (by.type === 'merge_node' && Path.equals(by.path, op.path)) return []
      if (by.type === 'split_node' && Path.equals(by.path, op.path)) {
        return [op]
      }
      if (
        by.type === 'remove_node' &&
        (Path.equals(by.path, Path.previous(op.path)) ||
          Path.equals(by.path, op.path))
      ) {
        return []
      }
      const path = mapPath(op.path, by)
      if (!path || !Path.hasPrevious(path)) return null
      const previous = mapOffset(
        { path: Path.previous(op.path), offset: op.position },
        by,
        'after'
      )
      if (!previous || !Path.equals(previous.path, Path.previous(path))) {
        return null
      }
      const properties =
        by.type === 'set_node' && Path.equals(by.path, op.path)
          ? withProperties(op.properties, setChanges(by))
          : op.properties
      return [{ ...op, path, position: previous.offset, properties }]
    }
  }
}

const opposite = (side: Side): Side => (side === 'after' ? 'before' : 'after')

const losesRescuedNode = (
  op: Operation,
  next: Operation | undefined,
  by: Operation
): boolean =>
  op.type === 'move_node' &&
  next?.type === 'remove_node' &&
  by.type === 'remove_node' &&
  Path.isAncestor(next.path, op.path) &&
  Path.isAncestor(by.path, op.newPath)

type TransformOperationsFrame = {
  operations: Operation[]
  operationIndex: number
  byPrefix: Operation[]
}

export const transformOperations = (
  operations: Operation[],
  by: Operation[],
  side: Side,
  keep = false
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

      const remainingBy = byIndex < currentBy.length ? currentBy : []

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
      const restoreBoundary =
        keep &&
        side === 'before' &&
        currentOp.type === 'insert_node' &&
        byOperation.type === 'merge_node' &&
        Path.equals(currentOp.path, byOperation.path)
      const opResult = restoreBoundary
        ? [Operation.inverse(byOperation), currentOp]
        : transformOperation(currentOp, byOperation, side, keep)
      const byResult = restoreBoundary
        ? []
        : transformOperation(byOperation, currentOp, oppositeSide, keep)
      if (!opResult || !byResult) return null
      if (
        losesRescuedNode(
          currentOp,
          currentOperations[operationIndex + 1],
          byOperation
        )
      ) {
        return null
      }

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

const transformSelectionAfter = (
  batch: History['undos'][number],
  ops: Operation[]
) => {
  if (batch.selectionAfter) {
    batch.selectionAfter = transformRange(batch.selectionAfter, ops)
  }
}

const same = (a: Operation[], b: Operation[]) =>
  a.length === b.length && a.every((op, index) => op === b[index])

const rebaseRedos = (
  redos: History['redos'],
  op: Operation,
  side: Side,
  keep: boolean
) => {
  let unsaved: Operation[] = [op]
  for (let i = redos.length - 1; i >= 0 && unsaved.length; i--) {
    const batch = redos[i]
    if (batch.operations.length === 0) {
      batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
      transformSelectionAfter(batch, unsaved)
      continue
    }
    const result = transformOperations(batch.operations, unsaved, side, keep)
    if (!result || !result[0].length) {
      redos.splice(0, i + 1)
      return
    }
    batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
    if (!same(result[0], batch.operations)) batch.operations = result[0]
    unsaved = result[1]
    transformSelectionAfter(batch, unsaved)
  }
}

const rebaseUndos = (
  undos: History['undos'],
  op: Operation,
  side: Side,
  keep: boolean
) => {
  let unsaved: Operation[] = [op]
  for (let i = undos.length - 1; i >= 0 && unsaved.length; i--) {
    const batch = undos[i]
    if (batch.operations.length === 0) {
      batch.selectionBefore = transformRange(batch.selectionBefore, unsaved)
      transformSelectionAfter(batch, unsaved)
      continue
    }
    const inverse = batch.operations.map(Operation.inverse).reverse()
    const result = transformOperations(inverse, unsaved, side, keep)
    if (!result) {
      unsaved = batch.operations.concat(unsaved)
      undos.splice(i, 1)
      continue
    }
    transformSelectionAfter(batch, unsaved)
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

export const rebaseHistory = (
  history: History,
  op: Operation,
  side: Side = 'after',
  keep = false
) => {
  rebaseRedos(history.redos, op, side, keep)
  rebaseUndos(history.undos, op, side, keep)
}
