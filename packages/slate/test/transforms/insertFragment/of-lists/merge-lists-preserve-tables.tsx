/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Editor.insertFragment(
    editor,
    <fragment>
      <block type="ul">
        <block type="li">x</block>
        <block type="li">y</block>
      </block>
    </fragment>,
    { ...options, shouldPreserve: node => node.type === 'table' }
  )
}
export const input = (
  <editor>
    <block type="ul">
      <block type="li">
        a<cursor />b
      </block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block type="ul">
      <block type="li">ax</block>
      <block type="li">
        y<cursor />b
      </block>
    </block>
  </editor>
)
