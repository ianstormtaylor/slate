import { Editor, EditorInterface } from '../interfaces/editor'
import { Node } from '../interfaces/node'
import { Range } from '../interfaces/range'
import { Path } from '../interfaces/path'
import { Point, Text } from '../interfaces'
import { getInsertionPoint } from '../utils/get-insertion-point'

export const marks: EditorInterface['marks'] = (editor, options = {}) => {
  const { marks, selection } = editor

  if (!selection) {
    return null
  }
  let { anchor, focus } = selection

  if (marks) {
    return marks
  }

  if (Range.isExpanded(selection)) {
    const isBackward = Range.isBackward(selection)
    if (isBackward) {
      ;[focus, anchor] = [anchor, focus]
    }
    /**
     * COMPAT: Make sure hanging ranges (caused by double clicking in Firefox)
     * do not adversely affect the returned marks.
     */
    const [anchorParent] = Editor.parent(editor, anchor.path)
    const inMarkableVoid =
      editor.isVoid(anchorParent) && editor.markableVoid(anchorParent)
    const isEnd = Editor.isEnd(editor, anchor, anchor.path)
    if (isEnd && !inMarkableVoid) {
      const after = Editor.after(editor, anchor as Point)
      if (after) {
        anchor = after
      }
    }

    const [match] = Editor.nodes<Text>(editor, {
      match: (n, p) => {
        if (!Node.isText(n)) {
          return false
        }
        const [parent] = Editor.parent(editor, p)
        return !editor.isVoid(parent) || editor.markableVoid(parent)
      },
      at: {
        anchor,
        focus,
      },
      voids: true,
    })

    if (match) {
      const [node] = match
      const { text, ...rest } = node
      return rest
    } else {
      return {}
    }
  }

  const insertion = getInsertionPoint(editor, anchor)
  if (insertion.affinity) {
    const [node] = Editor.leaf(editor, insertion.point)
    const { text, ...rest } = node
    return rest
  }

  const { path } = anchor

  let [node] = Editor.leaf(editor, path)

  const sibling = Path.hasPrevious(path)
    ? Node.get(editor, Path.previous(path))
    : undefined
  const isAfterVoid =
    sibling &&
    Node.isElement(sibling) &&
    (Editor.isVoid(editor, sibling) ||
      Editor.isElementReadOnly(editor, sibling))

  if (anchor.offset === 0 && !isAfterVoid) {
    const prev = Editor.previous(editor, { at: path, match: Node.isText })
    const markedVoid = Editor.above(editor, {
      match: n =>
        Node.isElement(n) && Editor.isVoid(editor, n) && editor.markableVoid(n),
    })
    if (!markedVoid) {
      const block = Editor.above(editor, {
        match: n => Node.isElement(n) && Editor.isBlock(editor, n),
      })

      if (prev && block) {
        const [prevNode, prevPath] = prev
        const [, blockPath] = block

        if (Path.isAncestor(blockPath, prevPath)) {
          node = prevNode
        }
      }
    }
  }

  const { text, ...rest } = node
  return rest
}
