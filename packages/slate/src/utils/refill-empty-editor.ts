import { Editor, Transforms } from '../interfaces'

export const refillEmptyEditor = (editor: Editor): void => {
  if (editor.children.length === 0) {
    Transforms.insertNodes(
      editor,
      { children: [{ text: '' }] },
      { at: [0], select: true }
    )
  }
}
