/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = editor => {
  Transforms.move(editor)
}
export const input = (
  <editor>
    <block>
      one
      <inline void nonSelectable>
        <cursor />
      </inline>
      two
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>
      one
      <inline void nonSelectable>
        <text />
      </inline>
      <cursor />
      two
    </block>
  </editor>
)
