/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.moveNodes(editor, {
    at: [0],
    match: () => true,
    mode: 'highest',
    to: [1],
  })
}
export const input = (
  <editor>
    <block>one</block>
    <block>two</block>
  </editor>
)
export const output = (
  <editor>
    <block>one</block>
    <block>two</block>
  </editor>
)
