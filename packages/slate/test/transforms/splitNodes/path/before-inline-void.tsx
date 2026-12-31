/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.splitNodes(editor, { at: [0, 1] })
}
export const input = (
  <editor>
    <block>
      one
      <inline void>
        <text>two</text>
      </inline>
      three
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>one</block>
    <block>
      <text />
      <inline void>
        <text>two</text>
      </inline>
      three
    </block>
  </editor>
)
