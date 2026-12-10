/** @jsx jsx */
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  Transforms.insertFragment(
    editor,
    <fragment>
      <block>one</block>
      <block a>
        <block b>two</block>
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
    <block>woone</block>
    <block a>
      <block b>
        two
        <cursor />
      </block>
    </block>
    <block>rd</block>
  </editor>
)
