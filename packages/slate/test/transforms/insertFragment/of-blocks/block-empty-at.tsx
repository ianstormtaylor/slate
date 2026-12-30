/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Transforms.insertFragment(
    editor,
    <fragment>
      <block b>one</block>
      <block b>two</block>
    </fragment>,
    { ...options, at: { path: [1, 0], offset: 0 } }
  )
}
export const input = (
  <editor>
    <block>before</block>
    <block a>
      <cursor />
    </block>
    <block>after</block>
  </editor>
)
export const output = (
  <editor>
    <block>before</block>
    <block b>
      <cursor />
      one
    </block>
    <block b>two</block>
    <block>after</block>
  </editor>
)
