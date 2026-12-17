/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Transforms.insertFragment(
    editor,
    <fragment>
      <block>one</block>
      <block type="table">
        <block type="cell">two</block>
      </block>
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
    <block>woone</block>
    <block type="table">
      <block type="cell">
        two
        <cursor />
      </block>
    </block>
    <block>rd</block>
  </editor>
)
