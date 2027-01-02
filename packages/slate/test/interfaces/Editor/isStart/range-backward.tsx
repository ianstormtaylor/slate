/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>
      o<focus />n<anchor />e
    </block>
  </editor>
)
export const test = editor => {
  const { focus } = editor.selection
  return Editor.isStart(editor, focus, editor.selection)
}
export const output = true
