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
  assert.throws(() => {
    Transforms.moveNodes(editor, { at: [0], to: [1, 2] })
  }, 'Moving a node past the end of another node should fail')
  assert.throws(() => {
    Transforms.moveNodes(editor, { at: [0], to: [5, 0] })
  }, 'Moving a node into a missing node should fail')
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
