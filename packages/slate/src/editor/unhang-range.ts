import { Editor, EditorInterface } from '../interfaces/editor'
import { Range } from '../interfaces/range'
import { Path } from '../interfaces/path'
import { Node } from '../interfaces'

export const unhangRange: EditorInterface['unhangRange'] = (
  editor,
  range,
  options = {}
) => {
  const { voids = false } = options
  const [start, end] = Range.edges(range)

  // PERF: exit early if we can guarantee that the range isn't hanging.
  if (
    start.offset !== 0 ||
    end.offset !== 0 ||
    Range.isCollapsed(range) ||
    Path.hasPrevious(end.path)
  ) {
    return range
  }

  // A range that ends in a void selects the void, so it isn't hanging.
  if (!voids && Editor.void(editor, { at: end })) {
    return range
  }

  const endBlock = Editor.above(editor, {
    at: end,
    match: n => Node.isElement(n) && Editor.isBlock(editor, n),
    voids,
  })
  const blockPath = endBlock ? endBlock[1] : []
  const first = Editor.start(editor, start)
  const before = { anchor: first, focus: end }
  let skip = true

  for (const [node, path] of Editor.nodes(editor, {
    at: before,
    match: Node.isText,
    reverse: true,
    voids,
  })) {
    if (skip) {
      skip = false
      continue
    }

    const previous =
      Path.hasPrevious(path) && Node.get(editor, Path.previous(path))
    const isAfterVoid =
      previous && Node.isElement(previous) && Editor.isVoid(editor, previous)

    if (node.text !== '' || Path.isBefore(path, blockPath) || isAfterVoid) {
      const point = { ...end, path, offset: node.text.length }
      return Range.isBackward(range)
        ? { ...range, anchor: point }
        : { ...range, focus: point }
    }
  }

  return range
}
