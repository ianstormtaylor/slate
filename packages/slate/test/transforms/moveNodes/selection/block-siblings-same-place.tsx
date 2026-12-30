/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.moveNodes(editor, { to: [1] })
}
export const input = (
  <editor>
    <block>one</block>
    <block>
      <anchor />
      two
    </block>
    <block>three</block>
    <block>
      four
      <focus />
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>one</block>
    <block>
      <anchor />
      two
    </block>
    <block>three</block>
    <block>
      four
      <focus />
    </block>
  </editor>
)
