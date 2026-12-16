/** @jsx jsx */
import assert from 'assert'
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  const visited: (string | undefined)[] = []
  Transforms.insertFragment(
    editor,
    <fragment>
      <block type="table">
        <block type="row">
          <block type="cell">one</block>
        </block>
      </block>
    </fragment>,
    {
      ...options,
      shouldPreserve: node => {
        visited.push(node.type)
        return node.type === 'table'
      },
    }
  )
  assert.deepStrictEqual(visited, ['table'])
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
      <block type="row">
        <block type="cell">
          one
          <cursor />
        </block>
      </block>
    </block>
    <block>rd</block>
  </editor>
)
