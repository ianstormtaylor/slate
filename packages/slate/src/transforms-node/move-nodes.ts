import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { Path } from '../interfaces/path'
import { PathRef } from '../interfaces/path-ref'
import { matchPath } from '../utils/match-path'
import { Location, Node, Transforms } from '../interfaces'

/** @ignore */
export const moveNodes: NodeTransforms['moveNodes'] = (editor, options) => {
  Editor.withoutNormalizing(editor, () => {
    const {
      to,
      at = editor.selection,
      mode = 'lowest',
      select = false,
      voids = false,
    } = options
    let { match } = options

    if (!at) {
      return
    }

    if (match == null) {
      match = Location.isPath(at)
        ? matchPath(editor, at)
        : n => Node.isElement(n) && Editor.isBlock(editor, n)
    }

    const toRef = Editor.pathRef(editor, to)
    const pathRefs: PathRef[] = []
    let movedPath: Path | undefined

    try {
      // Keep partially collected refs reachable if a match callback throws.
      for (const [, p] of Editor.nodes(editor, { at, match, mode, voids })) {
        pathRefs.push(Editor.pathRef(editor, p))
      }

      for (const pathRef of pathRefs) {
        const path = pathRef.unref()!
        let newPath = toRef.current!

        if (path.length !== 0 && Path.isSibling(path, newPath)) {
          const parent = Node.ancestor(editor, Path.parent(path))
          const lastIndex = parent.children.length - 1

          if (newPath[newPath.length - 1] > lastIndex) {
            newPath = Path.parent(newPath).concat(lastIndex)
          }
        }

        if (path.length !== 0) {
          editor.apply({ type: 'move_node', path, newPath })
          movedPath =
            Path.transform(path, { type: 'move_node', path, newPath }) ??
            undefined
        }

        if (
          toRef.current &&
          Path.isSibling(newPath, path) &&
          Path.isAfter(newPath, path)
        ) {
          // When performing a sibling move to a later index, the path at the destination is shifted
          // to before the insertion point instead of after. To ensure our group of nodes are inserted
          // in the correct order we increment toRef to account for that
          toRef.current = Path.next(toRef.current)
        }
      }
    } finally {
      toRef.unref()
      for (const ref of pathRefs) {
        if (ref.current) ref.unref()
      }
    }

    if (select && movedPath)
      Transforms.select(editor, Editor.end(editor, movedPath))
  })
}
