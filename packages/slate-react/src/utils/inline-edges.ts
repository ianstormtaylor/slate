import { Editor, Path, Point, Range } from 'slate'

const inlinePathAt = (editor: Editor, at: Point): Path | undefined => {
  const entry =
    Editor.elementReadOnly(editor, { at }) ?? Editor.void(editor, { at })

  return entry && Editor.isInline(editor, entry[0]) ? entry[1] : undefined
}

export const getRangeAroundInlines = (editor: Editor, range: Range): Range => {
  let [start, end] = Range.edges(range)
  const startPath = inlinePathAt(editor, start)
  const endPath = inlinePathAt(editor, end)

  if (startPath && endPath && Path.equals(startPath, endPath)) {
    return range
  }

  if (startPath && Path.hasPrevious(startPath)) {
    start = Editor.end(editor, Path.previous(startPath))
  }

  if (endPath && Editor.hasPath(editor, Path.next(endPath))) {
    end = Editor.start(editor, Path.next(endPath))
  }

  return Range.isBackward(range)
    ? { anchor: end, focus: start }
    : { anchor: start, focus: end }
}
