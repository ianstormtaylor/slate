/** @jsx jsx */
import { Editor, Transforms, Element } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>one</block>
    <block>two</block>
    <block>three</block>
    <block>four</block>
  </editor>
)
export const run = editor => {
  Transforms.mergeNodes(editor, {
    at: {
      anchor: { path: [1, 0], offset: 0 },
      focus: { path: [2, 0], offset: 0 },
    },
    match: n => Element.isElement(n) && Editor.isBlock(editor, n),
  })
}
export const output = (
  <editor>
    <block>one</block>
    <block>three</block>
    <block>four</block>
  </editor>
)
