import { Editor, Transforms } from '../interfaces'

/**
 * Select an empty block in an editor that a delete at the selection left without
 * children, since an empty editor has no point to select.
 */
export const refillEmptyEditor = (editor: Editor): void => {
  if (editor.children.length === 0) {
    Transforms.insertNodes(
      editor,
      { children: [{ text: '' }] },
      { at: [0], select: true }
    )
  }
}
