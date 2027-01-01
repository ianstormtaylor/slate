import { Editor, Node, Transforms } from '../interfaces'

export const refillEmptyEditor = (editor: Editor): void => {
  if (editor.selection) return

  const [, path] = Node.first(editor, [])
  Transforms.insertNodes(
    editor,
    path.length === 0 ? { children: [{ text: '' }] } : { text: '' },
    { at: path.concat(0), select: true }
  )
}
