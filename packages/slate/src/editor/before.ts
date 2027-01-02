import { Editor, EditorInterface } from '../interfaces/editor'
import { Element } from '../interfaces/element'
import { Node } from '../interfaces/node'

export const before: EditorInterface['before'] = (editor, at, options = {}) => {
  const anchor = Editor.start(editor, [])
  const focus = Editor.point(editor, at, { edge: 'start' })
  const range = { anchor, focus }
  const { distance = 1 } = options
  const atomicOrNonSelectable = Editor.above<Element>(editor, {
    at: focus,
    mode: 'highest',
    voids: true,
    match: n =>
      Node.isElement(n) &&
      (!editor.isSelectable(n) ||
        (!options.voids && (editor.isVoid(n) || editor.isElementReadOnly(n)))),
  })
  const isStartSkipped =
    atomicOrNonSelectable && !editor.isSelectable(atomicOrNonSelectable[0])
  let d = isStartSkipped ? 1 : 0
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
