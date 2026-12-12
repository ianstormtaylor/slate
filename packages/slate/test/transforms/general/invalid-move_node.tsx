/** @jsx jsx */
import assert from 'assert'
import { Transforms } from 'slate'
import { jsx } from '../..'

export const input = (
  <editor>
    <block>
      one
      <cursor />
    </block>
    <block>two</block>
  </editor>
)
export const run = editor => {
  // [1, 2] is past the end of the second block's children
  assert.throws(() => {
    Transforms.moveNodes(editor, { at: [0], to: [1, 2] })
  }, 'Moving a node past the end of another node should fail')
  // [5, 0] is inside a node that does not exist
  assert.throws(() => {
    Transforms.moveNodes(editor, { at: [0], to: [5, 0] })
  }, 'Moving a node into a missing node should fail')
  // the failed moves above leave the editor untouched, and [2] is the
  // parent's length, which means move to the end
  Transforms.moveNodes(editor, { at: [0], to: [2], select: true })
}
export const output = (
  <editor>
    <block>two</block>
    <block>
      one
      <cursor />
    </block>
  </editor>
)
