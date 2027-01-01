/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.liftNodes(editor, { at: [0, 1] })
}
export const input = (
  <editor>
    <block>
      <block>
        <block>one</block>
      </block>
      <block>
        <block>two</block>
      </block>
      <block>
        <block void>three</block>
        <block>four</block>
      </block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>
      <block>
        <block>one</block>
      </block>
    </block>
    <block>
      <block>two</block>
    </block>
    <block>
      <block>
        <block void>three</block>
        <block>four</block>
      </block>
    </block>
  </editor>
)
