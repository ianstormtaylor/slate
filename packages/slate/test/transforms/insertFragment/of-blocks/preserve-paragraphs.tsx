/** @jsx jsx */
import assert from 'assert'
import { Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor, options = {}) => {
  let calls = 0
  Transforms.insertFragment(
    editor,
    <fragment>
      <block>one</block>
      <block>two</block>
    </fragment>,
    {
      ...options,
      shouldPreserve: () => {
        calls++
        return true
      },
    }
  )
  assert.strictEqual(calls, 0)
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
    <block>
      two
      <cursor />
      rd
    </block>
  </editor>
)
