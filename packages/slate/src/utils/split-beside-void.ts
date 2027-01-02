import { Editor, NodeMatch } from '../interfaces/editor'
import { Node } from '../interfaces/node'
import { Path } from '../interfaces/path'
import { Point } from '../interfaces/point'

/**
 * Split the matched nodes around the block void that contains `point`, before
 * it for a `start` edge and after it for an `end` edge. Nodes that have nothing
 * on the other side of the void are not split, so none are left empty.
 *
 * Returns `false` when `point` is not in a block void.
 */
export const splitBesideVoid = (
  editor: Editor,
  point: Point,
  edge: 'start' | 'end',
  options: { match: NodeMatch<Node>; mode: 'highest' | 'lowest' }
): boolean => {
  const voidEntry = Editor.void(editor, { at: point, mode: 'highest' })

  if (!voidEntry || editor.isInline(voidEntry[0])) {
    return false
  }

  const [, voidPath] = voidEntry
  const [highest] = Editor.nodes(editor, { at: point, ...options })

  if (!highest) {
    return true
  }

  const minDepth = Math.max(highest[1].length, 1)
  let index = voidPath[voidPath.length - 1]
  let position = edge === 'start' ? index : index + 1

  for (let depth = voidPath.length - 1; depth >= minDepth; depth--) {
    const path: Path = voidPath.slice(0, depth)
    const node = Node.get(editor, path)

    if (!Node.isElement(node)) break
    if (editor.isIsolated(node) && depth > highest[1].length) break

    index = path[depth - 1]

    if (position > 0 && position < node.children.length) {
      editor.apply({
        type: 'split_node',
        path,
        position,
        properties: editor.getSplitProperties(node, path),
      })
      position = index + 1
    } else {
      position = position === 0 ? index : index + 1
    }
  }

  return true
}
