/** @jsx jsx */
import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>
      <text bold>before</text>
      <inline void>
        <text />
      </inline>
      <text>
        <cursor />
        after
      </text>
    </block>
  </editor>
)
export const test = editor => {
  const marks = Editor.marks(editor)
  editor.insertText('x')
  return { marks, typed: Editor.string(editor, [0, 2]) }
}
export const output = { marks: {}, typed: 'xafter' }
