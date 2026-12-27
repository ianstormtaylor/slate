import { Editor, EditorInterface } from '../interfaces/editor'
import { Node } from '../interfaces/node'

export const after: EditorInterface['after'] = (editor, at, options = {}) => {
  const anchor = Editor.point(editor, at, { edge: 'end' })
  const focus = Editor.end(editor, [])
  const range = { anchor, focus }
  const { distance = 1 } = options
  // `positions` yields no points inside a non-selectable element, so the first
  // one is only the starting point itself when that point is selectable.
  const isInNonSelectable = Editor.above(editor, {
    at: anchor,
    voids: true,
    match: n => Node.isElement(n) && !editor.isSelectable(n),
  })
  let d = isInNonSelectable ? 1 : 0
  let target

  for (const p of Editor.positions(editor, {
    ...options,
    at: range,
  })) {
    if (d > distance) {
      break
    }

    if (d !== 0) {
      target = p
    }

    d++
  }

  return target
}
