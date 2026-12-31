import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { Range } from '../interfaces/range'
import { Path } from '../interfaces/path'
import { PointRef } from '../interfaces/point-ref'
import { Transforms } from '../interfaces/transforms'
import { Node } from '../interfaces/node'
import { Point } from '../interfaces/point'
import { Location } from '../interfaces'
import { refillEmptyEditor } from '../utils/refill-empty-editor'

/**
 * Convert a range into a point by deleting it's content.
 */
const deleteRange = (editor: Editor, range: Range): Point | null => {
  if (Range.isCollapsed(range)) {
    return range.anchor
  } else {
    const [, end] = Range.edges(range)
    const endVoid = Editor.void(editor, { at: end, mode: 'highest' })
    const afterVoid =
      endVoid && editor.isInline(endVoid[0])
        ? Editor.after(editor, endVoid[1])
        : undefined
    const endBlock =
      endVoid &&
      Editor.above(editor, {
        at: endVoid[1],
        match: n => Node.isElement(n) && Editor.isBlock(editor, n),
      })
    const isInEndBlock =
      afterVoid && endBlock && Path.isAncestor(endBlock[1], afterVoid.path)
    const pointRef = Editor.pointRef(editor, isInEndBlock ? afterVoid : end)
    try {
      Transforms.delete(editor, { at: range })
      return pointRef.current
    } finally {
      pointRef.unref()
    }
  }
}

export const splitNodes: NodeTransforms['splitNodes'] = (
  editor,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    const {
      mode = 'lowest',
      voids = false,
      select = options.at == null,
    } = options
    let { match, at = editor.selection, height = 0, always = false } = options

    if (!at) return

    const isDefaultMatch = match == null && !Location.isPath(at)

    if (match == null) {
      match = n => Node.isElement(n) && Editor.isBlock(editor, n)
    }

    if (Location.isRange(at)) {
      at = deleteRange(editor, at)
      if (!at) {
        if (options.at == null) {
          refillEmptyEditor(editor)
          Transforms.collapse(editor, { edge: 'start' })
        }
        return
      }
    }

    const target = at

    // If the target is a path, the default height-skipping and position
    // counters need to account for us potentially splitting at a non-leaf.
    if (Location.isPath(at)) {
      const path = at
      const point = Editor.point(editor, path)
      const [parent] = Editor.parent(editor, path)
      match = n => n === parent
      height = point.path.length - path.length + 1
      at = point
      always = true
    }

    const beforeRef = Editor.pointRef(editor, at, {
      affinity: 'backward',
    })
    let afterRef: PointRef | undefined
    try {
      const [highest] = Editor.nodes(editor, { at, match, mode, voids })

      if (!highest) {
        return
      }

      // Only a void above the target blocks the split. A path can point to a
      // void, or to a node that starts with one.
      const voidMatch = Editor.void(editor, { at: target, mode: 'highest' })
      const nudge = 0

      if (!voids && voidMatch) {
        const [voidNode, voidPath] = voidMatch

        if (editor.isInline(voidNode)) {
          let after = Editor.after(editor, voidPath)

          if (!after) {
            const text = { text: '' }
            const afterPath = Path.next(voidPath)
            Transforms.insertNodes(editor, text, { at: afterPath, voids })
            after = Editor.point(editor, afterPath)!
          }

          at = after
          always = true
        }

        const siblingHeight = at.path.length - voidPath.length
        height = siblingHeight + 1
        always = true
      }

      afterRef = Editor.pointRef(editor, at)
      const depth = at.path.length - height
      const [, highestPath] = highest
      const lowestPath = at.path.slice(0, depth)
      let position = height === 0 ? at.offset : at.path[depth] + nudge

      for (const [node, path] of Editor.levels(editor, {
        at: lowestPath,
        reverse: true,
        voids,
      })) {
        let split = false

        if (
          path.length < highestPath.length ||
          path.length === 0 ||
          (!voids && Node.isElement(node) && Editor.isVoid(editor, node)) ||
          (Node.isElement(node) &&
            Editor.isIsolated(editor, node) &&
            (isDefaultMatch || !Path.equals(path, highestPath)))
        ) {
          break
        }

        const point = beforeRef.current!
        const isEnd = Editor.isEnd(editor, point, path)

        if (always || !beforeRef || !Editor.isEdge(editor, point, path)) {
          split = true
          const properties = editor.getSplitProperties(node, path)
          editor.apply({
            type: 'split_node',
            path,
            position,
            properties,
          })
        }

        position = path[path.length - 1] + (split || isEnd ? 1 : 0)
      }

      if (select) {
        const point = afterRef.current || Editor.end(editor, [])
        Transforms.select(editor, point)
      }
    } finally {
      beforeRef.unref()
      afterRef?.unref()
    }
  })
}
