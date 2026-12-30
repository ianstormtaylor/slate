/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../../..'

export const input = (
  <editor>
    <block a>
      <block a>one</block>
      <block>two</block>
    </block>
  </editor>
)
export const test = editor => {
  return Array.from(
    Editor.nodes(editor, {
      at: [],
      match: n => n.a === true,
      mode: 'all',
      universal: true,
    })
  )
}
export const output = [
  [
    <block a>
      <block a>one</block>
      <block>two</block>
    </block>,
    [0],
  ],
  [<block a>one</block>, [0, 0]],
]
