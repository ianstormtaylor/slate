/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Transforms.insertFragment(
    editor,
    <fragment>
      <block type="table">
        <block type="cell">one</block>
      </block>
      <block>two</block>
    </fragment>,
    { ...options, shouldPreserve: node => node.type === 'table' }
  )
}
export const input = (
  <editor>
    <block>
      wo
      <cursor />
      rd
    </block>
  </editor>
)
export const output = (
  <editor>
    <block>wo</block>
    <block type="table">
      <block type="cell">one</block>
    </block>
    <block>
      two
      <cursor />
      rd
    </block>
  </editor>
)
