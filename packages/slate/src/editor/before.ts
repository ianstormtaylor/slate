import { Editor, EditorInterface } from '../interfaces/editor'
import { Node } from '../interfaces/node'

export const before: EditorInterface['before'] = (editor, at, options = {}) => {
  const anchor = Editor.start(editor, [])
  const focus = Editor.point(editor, at, { edge: 'start' })
  const range = { anchor, focus }
  const { distance = 1 } = options
  // `positions` yields no points inside a non-selectable element, so the first
  // one is only the starting point itself when that point is selectable.
  const isInNonSelectable = Editor.above(editor, {
    at: focus,
    voids: true,
    match: n => Node.isElement(n) && !editor.isSelectable(n),
  })
  let d = isInNonSelectable ? 1 : 0
  let target

  for (const p of Editor.positions(editor, {
    ...options,
    at: range,
    reverse: true,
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
