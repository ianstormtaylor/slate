/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.delete(editor)
}
export const input = (
  <editor>
    <block type="paragraph">
      one
      <anchor />
    </block>
    <block type="list">
      <block type="item">
        <focus />
        two
        <inline>three</inline>
        four
      </block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block type="paragraph">
      one
      <cursor />
      two
      <inline>three</inline>
      four
    </block>
  </editor>
)
