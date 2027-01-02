/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.unwrapNodes(editor, {
    at: { path: [0, 1, 0], offset: 1 },
    match: n => n.a === true,
    split: true,
  })
}
export const input = (
  <editor>
    <block a>
      <block>one</block>
      <block>two</block>
      <block>three</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block a>
      <block>one</block>
    </block>
    <block>two</block>
    <block a>
      <block>three</block>
    </block>
  </editor>
)
