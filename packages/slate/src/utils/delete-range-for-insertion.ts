import { Editor, Path, Point, PointRef, Range, Transforms } from '../interfaces'

export const deleteRangeForInsertion = (
  editor: Editor,
  at: Range,
  voids: boolean
): Point | null => {
  const [start, end] = Range.edges(at)
  const endVoid = voids
    ? undefined
    : Editor.void(editor, { at: end, mode: 'highest' })
  // A range inside a single void doesn't select the void itself.
  if (endVoid && Path.isAncestor(endVoid[1], start.path)) return null

  const removedEnd =
    endVoid ??
    (voids
      ? undefined
      : Editor.elementReadOnly(editor, { at: end, mode: 'highest' }))
  const removedStart = removedEnd
    ? Editor.elementReadOnly(editor, { at: start, mode: 'highest' }) ??
      Editor.void(editor, { at: start, mode: 'highest' })
    : undefined
  const startRef = Editor.pointRef(editor, start)
  let endRef: PointRef | undefined
  let afterRef: PointRef | undefined
  try {
    endRef = Editor.pointRef(editor, end)
    if (removedEnd && editor.isInline(removedEnd[0])) {
      const nextPath = Path.next(removedEnd[1])
      if (Editor.hasPath(editor, nextPath)) {
        afterRef = Editor.pointRef(editor, Editor.start(editor, nextPath), {
          affinity: 'backward',
        })
      }
    }
    Transforms.delete(editor, { at, voids })
    const point = startRef.current ?? endRef.current ?? afterRef?.current
    if (point) return point
  } finally {
    startRef.unref()
    endRef?.unref()
    afterRef?.unref()
  }

  if (!removedStart) return null
  const [element, path] = removedStart
  if (editor.isInline(element)) {
    if (Path.hasPrevious(path)) return Editor.end(editor, Path.previous(path))
    Transforms.insertNodes(editor, { text: '' }, { at: path })
  } else {
    Transforms.insertNodes(editor, { children: [{ text: '' }] }, { at: path })
  }
  return Editor.start(editor, path)
}
