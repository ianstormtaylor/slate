import { Node } from 'slate'

export const input = {
  node: { children: [{ text: 'hi' }], type: 'paragraph' },
  props: { type: 'heading' },
}
export const test = ({ node, props }) => {
  return Node.matches(node, props)
}
export const output = false
