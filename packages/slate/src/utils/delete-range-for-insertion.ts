import { Editor, Path, Point, PointRef, Range, Transforms } from '../interfaces'

export const deleteRangeForInsertion = (
  editor: Editor,
  at: Range,
  voids: boolean
): Point | null => {
  const [start, end] = Range.edges(at)
  const removedElement =
    !voids && Editor.elementReadOnly(editor, { at: end })
      ? Editor.elementReadOnly(editor, { at: start, mode: 'highest' }) ??
        Editor.void(editor, { at: start, mode: 'highest' })
      : undefined
  const startRef = Editor.pointRef(editor, start)
  let endRef: PointRef | undefined
  try {
    endRef = Editor.pointRef(editor, end)
    Transforms.delete(editor, { at, voids })
    const point = startRef.current ?? endRef.current
    if (point) return point
  } finally {
    startRef.unref()
    endRef?.unref()
  }

  if (!removedElement) return null
  const [element, path] = removedElement
  if (editor.isInline(element)) {
    if (Path.hasPrevious(path)) return Editor.end(editor, Path.previous(path))
    Transforms.insertNodes(editor, { text: '' }, { at: path })
  } else {
    Transforms.insertNodes(editor, { children: [{ text: '' }] }, { at: path })
  }
  return Editor.start(editor, path)
}
