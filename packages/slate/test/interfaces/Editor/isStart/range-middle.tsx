/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>
      f<anchor />
      ou
      <focus />r
    </block>
  </editor>
)
export const test = editor => {
  const point = { path: [0, 0], offset: 2 }
  return Editor.isStart(editor, point, editor.selection)
}
export const output = false
