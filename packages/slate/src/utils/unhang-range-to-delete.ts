import { Editor, Element, Node, Path, Range, Transforms } from '../interfaces'

/**
 * Unhang a range that is about to be deleted. `Editor.unhangRange` moves the
 * end back over voids, so remove the ones that it leaves out of the range.
 */
export const unhangRangeToDelete = (
  editor: Editor,
  range: Range,
  voids: boolean
): Range => {
  const unhung = Editor.unhangRange(editor, range, { voids })
  const end = Range.end(range)

  if (voids || Editor.void(editor, { at: end })) {
    return unhung
  }

  const skipped = Array.from(
    Editor.nodes(editor, {
      at: { anchor: Range.end(unhung), focus: end },
      match: n => Node.isElement(n) && Editor.isVoid(editor, n),
      mode: 'highest',
    }),
    ([, path]) => path
  )

  for (let path of skipped.reverse()) {
    // Remove the ancestors that would be left empty as well.
    while (path.length > 1) {
      const parentPath = Path.parent(path)
      const parent = Node.get(editor, parentPath) as Element
      if (parent.children.length > 1 || editor.isIsolated(parent)) break
      path = parentPath
    }

    Transforms.removeNodes(editor, { at: path })
  }

  return unhung
}
