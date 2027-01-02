import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { Path } from '../interfaces/path'
import { Element } from '../interfaces/element'
import { Range } from '../interfaces/range'
import { Transforms } from '../interfaces/transforms'
import { Text } from '../interfaces/text'
import { Scrubber } from '../interfaces/scrubber'
import { Node } from '../interfaces/node'
import { Location } from '../interfaces'
import { refillEmptyEditor } from '../utils/refill-empty-editor'

const isOnlyChildChain = (
  editor: Editor,
  node: Node,
  target: Node
): boolean => {
  return (
    node !== editor &&
    Node.isElement(node) &&
    node.children.length === 1 &&
    (node.children[0] === target ||
      isOnlyChildChain(editor, node.children[0], target))
  )
}

export const mergeNodes: NodeTransforms['mergeNodes'] = (
  editor,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    let { match, at = editor.selection } = options
    const { hanging = false, voids = false, mode = 'lowest' } = options

    if (!at) {
      return
    }

    const isPathMerge = Location.isPath(at)
    const pathAt = isPathMerge ? (at as Path) : null
    const usesDefaultSiblingMatch = match == null && isPathMerge

    if (match == null) {
      if (isPathMerge) {
        const [parent] = Editor.parent(editor, at)
        match = n => parent.children.includes(n)
      } else {
        match = n => Node.isElement(n) && Editor.isBlock(editor, n)
      }
    }

    if (!hanging && Location.isRange(at)) {
      at = Editor.unhangRange(editor, at, { voids })
    }

    if (Location.isRange(at)) {
      if (Range.isCollapsed(at)) {
        at = at.anchor
      } else {
        const [start, end] = Range.edges(at)
        const endVoid =
          !voids && Editor.void(editor, { at: end, mode: 'highest' })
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
          Transforms.delete(editor, { at, voids, hanging })

          for (const path of Path.ancestors(start.path, { reverse: true })) {
            if (
              !pointRef.current ||
              !Path.isBefore(path, pointRef.current.path)
            ) {
              break
            }
            const node = Node.getIf(editor, path)
            if (node && Node.isElement(node) && node.children.length === 0) {
              Transforms.removeNodes(editor, { at: path, voids })
            }
          }

          const point = pointRef.current
          if (!point) {
            if (options.at == null) {
              refillEmptyEditor(editor)
              Transforms.collapse(editor, { edge: 'start' })
            }
            return
          }
          at = point
        } finally {
          pointRef.unref()
        }

        if (options.at == null) {
          Transforms.select(editor, at)
        }
      }
    }

    const [current] = Editor.nodes(editor, { at, match, voids, mode })
    if (!current || current[1].length === 0) {
      return
    }

    const [node, path] = current
    const previousPath =
      usesDefaultSiblingMatch && pathAt && Path.hasPrevious(pathAt)
        ? Path.previous(pathAt)
        : null
    const prev = previousPath
      ? Editor.node(editor, previousPath)
      : Editor.previous(editor, { at: path, match, voids, mode })

    if (!prev || !Path.isBefore(prev[1], path)) {
      return
    }

    const [prevNode, prevPath] = prev
    const newPath = Path.next(prevPath)
    const commonPath = Path.common(path, prevPath)
    const levels = Array.from(Editor.levels(editor, { at: path }), ([n]) => n)
      .slice(commonPath.length)
      .slice(0, -1)

    // Determine if the merge will leave an ancestor of the path empty as a
    // result, in which case we'll want to remove it after merging.
    const emptyAncestor = Editor.above(editor, {
      at: path,
      mode: 'highest',
      match: n => levels.includes(n) && isOnlyChildChain(editor, n, node),
    })

    let properties
    let position
    let removePrevious: boolean | undefined

    // Ensure that the nodes are equivalent, and figure out what the position
    // and extra properties of the merge will be.
    if (Node.isText(node) && Node.isText(prevNode)) {
      const { text, ...rest } = node
      position = prevNode.text.length
      properties = rest as Partial<Text>
    } else if (Node.isElement(node) && Node.isElement(prevNode)) {
      if (
        node.children.length > 0 &&
        prevNode.children.length > 0 &&
        Editor.hasInlines(editor, node) !== Editor.hasInlines(editor, prevNode)
      ) {
        removePrevious = Editor.shouldMergeNodesRemovePrevNode(
          editor,
          prev,
          current
        )
        if (!removePrevious) {
          throw new Error(
            `Cannot merge the node at path [${path}] with the previous node at path [${prevPath}] because their children are not the same kind: one contains blocks and the other contains text or inline nodes.`
          )
        }
      }
      const { children, ...rest } = node
      position = prevNode.children.length
      properties = rest as Partial<Element>
    } else {
      throw new Error(
        `Cannot merge the node at path [${path}] with the previous sibling because it is not the same kind: ${Scrubber.stringify(
          node
        )} ${Scrubber.stringify(prevNode)}`
      )
    }

    const emptyRef = emptyAncestor && Editor.pathRef(editor, emptyAncestor[1])

    try {
      if (!Path.equals(path, newPath)) {
        Transforms.moveNodes(editor, { at: path, to: newPath, voids })
      }
      if (emptyRef) {
        Transforms.removeNodes(editor, { at: emptyRef.current!, voids })
      }
    } finally {
      emptyRef?.unref()
    }

    if (
      removePrevious ??
      Editor.shouldMergeNodesRemovePrevNode(editor, prev, current)
    ) {
      Transforms.removeNodes(editor, { at: prevPath, voids })
    } else {
      editor.apply({
        type: 'merge_node',
        path: newPath,
        position,
        properties,
      })
    }
  })
}
