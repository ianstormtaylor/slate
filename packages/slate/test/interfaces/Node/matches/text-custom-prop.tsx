import { Node } from 'slate'

export const input = {
  node: { text: 'hi', bold: true },
  props: { bold: true },
}
export const test = ({ node, props }) => {
  return Node.matches(node, props)
}
export const output = true
