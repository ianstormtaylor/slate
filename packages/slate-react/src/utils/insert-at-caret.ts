import { Range } from 'slate'
import { DOMEditor, DOMText, IS_ANDROID, IS_COMPOSING } from 'slate-dom'
import type { ReactEditor } from '../plugin/react-editor'

/**
 * Update a leaf's text node in place when `nextText` is the current text with
 * characters inserted at the caret.
 *
 * Assigning `textContent` replaces the text node, which detaches the browser
 * selection from it. Slate then writes the caret back with `setBaseAndExtent`,
 * and both the read that notices the detach and that write force a synchronous
 * layout in Chromium (about 70ms each on a long document), once per keystroke.
 * Inserting into the existing node keeps it, and the browser advances its own
 * caret past the inserted characters.
 *
 * Returns false, leaving the update to `textContent`, for every change that is
 * not a plain insertion at a collapsed caret inside the leaf's only text node.
 */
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

  // Insert one character that is already in front of the caret together with
  // the new ones, then remove the duplicate. A replacement that starts before
  // the caret moves the live range by the number of inserted characters, so
  // the caret ends up after the new text.
  const before = text.slice(0, offset)
  const start = /[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(before)
    ? offset - 2
    : offset - 1
  const node = textNode as DOMText
  node.insertData(start, nextText.slice(start, offset + added))
  node.deleteData(offset + added, offset - start)

  return true
}
