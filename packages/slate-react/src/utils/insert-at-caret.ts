import { Range } from 'slate'
import { DOMEditor, DOMText, IS_ANDROID, IS_COMPOSING } from 'slate-dom'
import type { ReactEditor } from '../plugin/react-editor'

export const insertAtCaret = (
  editor: ReactEditor,
  span: HTMLElement,
  nextText: string
): boolean => {
  const { selection } = editor
  const textNode = span.firstChild

  if (
    IS_ANDROID ||
    IS_COMPOSING.get(editor) ||
    !DOMEditor.isFocused(editor) ||
    !selection ||
    !Range.isCollapsed(selection) ||
    !textNode ||
    textNode !== span.lastChild ||
    textNode.nodeType !== textNode.TEXT_NODE
  ) {
    return false
  }

  const domSelection = DOMEditor.getWindow(editor).getSelection()

  if (
    !domSelection ||
    domSelection.rangeCount !== 1 ||
    domSelection.anchorNode !== textNode ||
    domSelection.focusNode !== textNode ||
    domSelection.anchorOffset !== domSelection.focusOffset
  ) {
    return false
  }

  const offset = domSelection.anchorOffset
  const text = (textNode as DOMText).data
  const added = nextText.length - text.length

  if (
    offset < 1 ||
    added < 1 ||
    text.slice(0, offset) !== nextText.slice(0, offset) ||
    text.slice(offset) !== nextText.slice(offset + added)
  ) {
    return false
  }

  const previousCharLength = /[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(
    text.slice(0, offset)
  )
    ? 2
    : 1
  const start = offset - previousCharLength
  const nextOffset = offset + added
  const node = textNode as DOMText
  node.insertData(start, nextText.slice(start, nextOffset))
  node.deleteData(nextOffset, previousCharLength)

  return true
}
