import { NodeTransforms } from '../interfaces/transforms/node'
import { Editor } from '../interfaces/editor'
import { Path } from '../interfaces/path'
import { PathRef } from '../interfaces/path-ref'
import { matchPath } from '../utils/match-path'
import { Location, Node, Transforms } from '../interfaces'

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

    const pathRefs: PathRef[] = []
    let lastRef: PathRef | undefined
    let movedPath: Path | null = null

    try {
      // Keep partially collected refs reachable if a match callback throws.
      for (const [, p] of Editor.nodes(editor, { at, match, mode, voids })) {
        pathRefs.push(Editor.pathRef(editor, p))
      }

      for (const pathRef of pathRefs) {
        const path = pathRef.current!
        if (path.length === 0) continue

        const lastPath = lastRef?.unref()
        let newPath = to

        if (lastPath) {
          // Keep the group in order by placing each node right after the last
          // one. An earlier sibling takes its index, because removing that
          // sibling shifts the last node back by one.
          newPath =
            Path.isSibling(path, lastPath) && Path.isBefore(path, lastPath)
              ? lastPath
              : Path.next(lastPath)
        } else if (Path.isSibling(path, newPath)) {
          const parent = Node.ancestor(editor, Path.parent(path))
          const lastIndex = parent.children.length - 1

          if (newPath[newPath.length - 1] > lastIndex) {
            newPath = Path.parent(newPath).concat(lastIndex)
          }
        }

        editor.apply({ type: 'move_node', path, newPath })
        lastRef = pathRef
      }
      movedPath = lastRef?.current ?? null
    } finally {
      for (const ref of pathRefs) {
        if (ref.current) ref.unref()
      }
    }

    if (select && movedPath)
      Transforms.select(editor, Editor.end(editor, movedPath))
  })
}
