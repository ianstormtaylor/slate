/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>
      <text>
        word
        <anchor />
      </text>
      <inline void markable>
        <text bold />
      </inline>
      <text>
        <focus />
        word
      </text>
    </block>
  </editor>
)
export const test = editor => {
  editor.markableVoid = node => node.markable
  return Editor.marks(editor)
}
export const output = { bold: true }
