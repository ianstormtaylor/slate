/** @jsx jsx  */
import { Editor, Text } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <element void>
      <text />
    </element>
  </editor>
)
export const test = editor => {
  const options = { at: [0, 0], match: Text.isText }
  return [
    Array.from(Editor.levels(editor, options)),
    Array.from(Editor.levels(editor, { ...options, voids: true })),
  ]
}
export const output = [[], [[<text />, [0, 0]]]]
