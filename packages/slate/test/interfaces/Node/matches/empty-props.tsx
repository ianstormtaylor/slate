import { Node } from 'slate'

export const input = {
  node: { children: [{ text: 'hi' }] },
  props: {},
}
export const test = ({ node, props }) => {
  return Node.matches(node, props)
}
export const output = true
