import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { Node } from '../interfaces/node'
import { Point } from '../interfaces/point'
import { Range } from '../interfaces/range'
import { Transforms } from '../interfaces/transforms'
import { Path } from '../interfaces/path'
import { getDefaultInsertLocation } from '../utils'
import { batchDirtyPaths } from '../core/batch-dirty-paths'
import { BaseInsertNodeOperation, Location, PointRef } from '../interfaces'
import { updateDirtyPaths } from '../core/update-dirty-paths'

/**
 * Get where to insert a node after a delete removed every point near it.
 */
const getLocationWithoutPoint = (editor: Editor, node: Node): Point | Path => {
  const [first, path] = Node.first(editor, [])
  if (Node.isText(first)) return Editor.start(editor, path)

  // Text and inlines need a block around them.
  if (
    path.length === 0 &&
    !(Node.isElement(node) && Editor.isBlock(editor, node))
  ) {
    Transforms.insertNodes(editor, { children: [{ text: '' }] }, { at: [0] })
    return Editor.start(editor, [])
  }

  return path.concat(0)
}

export const insertNodes: NodeTransforms['insertNodes'] = (
  editor,
  nodes,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    const {
      hanging = false,
      voids = false,
      mode = 'lowest',
      batchDirty = true,
    } = options
    let { at, match, select } = options

    if (Node.isNode(nodes)) {
      nodes = [nodes]
    }

    if (nodes.length === 0) {
      return
    }

    const [node] = nodes

    if (!at) {
      if (
        Node.isElement(node) &&
        editor.isInline(node) &&
        editor.selection &&
        Range.isCollapsed(editor.selection)
      ) {
        const point = Editor.insertionPoint(editor, editor.selection.anchor)
        if (!Point.equals(point, editor.selection.anchor))
          Transforms.select(editor, point)
      }
      at = getDefaultInsertLocation(editor)
      if (select !== false) {
        select = true
      }
    }

    if (select == null) {
      select = false
    }

    if (Location.isRange(at)) {
      if (!hanging) {
        at = Editor.unhangRange(editor, at, { voids })
      }

      if (Range.isCollapsed(at)) {
        at = at.anchor
      } else {
        const [start, end] = Range.edges(at)
        const startRef = Editor.pointRef(editor, start)
        let endRef: PointRef | undefined
        let beforeRef: PointRef | undefined
        try {
          endRef = Editor.pointRef(editor, end)
          const before = Editor.before(editor, start, { voids })
          if (before) beforeRef = Editor.pointRef(editor, before)
          Transforms.delete(editor, { at, voids, hanging })
          at =
            endRef.current ??
            startRef.current ??
            beforeRef?.current ??
            getLocationWithoutPoint(editor, node)
        } finally {
          startRef.unref()
          endRef?.unref()
          beforeRef?.unref()
        }
      }
    }

    if (Location.isPoint(at)) {
      if (match == null) {
        if (Node.isText(node)) {
          match = n => Node.isText(n)
        } else if (editor.isInline(node)) {
          match = n => Node.isText(n) || Editor.isInline(editor, n)
        } else {
          match = n => Node.isElement(n) && Editor.isBlock(editor, n)
        }
      }

      const [entry] = Editor.nodes(editor, {
        at: at.path,
        match,
        mode,
        voids,
      })

      if (entry) {
        const [, matchPath] = entry
        const pathRef = Editor.pathRef(editor, matchPath)
        try {
          const isAtEnd = Editor.isEnd(editor, at, matchPath)
          Transforms.splitNodes(editor, { at, match, mode, voids })
          at = isAtEnd ? Path.next(pathRef.current!) : pathRef.current!
        } finally {
          pathRef.unref()
        }
      } else {
        return
      }
    }

    const parentPath = Path.parent(at)
    let index = at[at.length - 1]

    if (!voids && Editor.void(editor, { at: parentPath })) {
      return
    }

    if (batchDirty) {
      // PERF: batch update dirty paths
      // batched ops used to transform existing dirty paths
      const batchedOps: BaseInsertNodeOperation[] = []
      const newDirtyPaths: Path[] = Path.levels(parentPath)
      batchDirtyPaths(
        editor,
        () => {
          for (const node of nodes as Node[]) {
            const path = parentPath.concat(index)
            index++

            const op: BaseInsertNodeOperation = {
              type: 'insert_node',
              path,
              node,
            }
            editor.apply(op)
            at = Path.next(at as Path)

            batchedOps.push(op)
            if (Node.isText(node)) {
              newDirtyPaths.push(path)
            } else {
              newDirtyPaths.push(
                ...Array.from(Node.nodes(node), ([, p]) => path.concat(p))
              )
            }
          }
        },
        () => {
          updateDirtyPaths(editor, newDirtyPaths, p => {
            let newPath: Path | null = p
            for (const op of batchedOps) {
              if (Path.operationCanTransformPath(op)) {
                newPath = Path.transform(newPath, op)
                if (!newPath) {
                  return null
                }
              }
            }
            return newPath
          })
        }
      )
    } else {
      for (const node of nodes as Node[]) {
        const path = parentPath.concat(index)
        index++

        editor.apply({ type: 'insert_node', path, node })
        at = Path.next(at as Path)
      }
    }

    at = Path.previous(at)

    if (select) {
      const point = Editor.end(editor, at)

      if (point) {
        Transforms.select(editor, point)
      }
    }
  })
}
