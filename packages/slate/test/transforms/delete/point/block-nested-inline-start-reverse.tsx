/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.delete(editor, { reverse: true })
}
export const input = (
  <editor>
    <block type="paragraph">one</block>
    <block type="list">
      <block type="item">
        <cursor />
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
