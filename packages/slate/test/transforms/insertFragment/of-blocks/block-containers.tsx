/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Transforms.insertFragment(
    editor,
    <fragment>
      <block a>
        <block b>one</block>
      </block>
    </fragment>,
    { ...options, preserveBlockContainers: true }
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
    <block a>
      <block b>
        one
        <cursor />
      </block>
    </block>
    <block>rd</block>
  </editor>
)
