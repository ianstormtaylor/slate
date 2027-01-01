/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.moveNodes(editor, { to: [2] })
}
export const input = (
  <editor>
    <block>
      <anchor />
      one
    </block>
    <block>
      <block>
        two
        <focus />
      </block>
      <block>three</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>
      <block>three</block>
    </block>
    <block>
      <anchor />
      one
    </block>
    <block>
      two
      <focus />
    </block>
  </editor>
)
