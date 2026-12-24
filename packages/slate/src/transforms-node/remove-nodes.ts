import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { matchPath } from '../utils/match-path'
import { Location, Node, PathRef } from '../interfaces'

/** @ignore */
export const removeNodes: NodeTransforms['removeNodes'] = (
  editor,
  options = {}
) => {
  Editor.withoutNormalizing(editor, () => {
    const { hanging = false, voids = false, mode = 'lowest' } = options
    let { at = editor.selection, match } = options

    if (!at) {
      return
    }

    if (match == null) {
      match = Location.isPath(at)
        ? matchPath(editor, at)
        : n => Node.isElement(n) && Editor.isBlock(editor, n)
    }

    if (!hanging && Location.isRange(at)) {
      at = Editor.unhangRange(editor, at, { voids })
    }

    const pathRefs: PathRef[] = []
    try {
      for (const [, path] of Editor.nodes(editor, { at, match, mode, voids })) {
        pathRefs.push(Editor.pathRef(editor, path))
      }
      for (const pathRef of pathRefs) {
        const path = pathRef.unref()
        if (path) {
          const [node] = Editor.node(editor, path)
          editor.apply({ type: 'remove_node', path, node })
        }
      }
    } finally {
      for (const ref of pathRefs) {
        if (ref.current) ref.unref()
      }
    }
  })
}
