/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.splitNodes(editor, { always: true })
}
export const input = (
  <editor>
    <block type="paragraph">
      <anchor />
      one
    </block>
    <block type="list">
      <block type="item">
        two
        <inline>three</inline>
        four
        <inline void>
          <focus />
        </inline>
        <text />
      </block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block type="paragraph">
      <text />
      <inline>
        <text />
      </inline>
      four
      <inline void>
        <text />
      </inline>
      <text />
    </block>
    <block type="paragraph">
      <cursor />
    </block>
  </editor>
)
