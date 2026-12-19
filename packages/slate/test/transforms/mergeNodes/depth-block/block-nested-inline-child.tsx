/** @jsx jsx */
import { jsx } from '../../..'
import { Transforms } from 'slate'

export const run = editor => {
  Transforms.mergeNodes(editor)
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
