/** @jsx jsx */

import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>one</block>
    <block readOnly>
      ab
      <inline nonSelectable>x</inline>
      cd
    </block>
    <block>two</block>
  </editor>
)

export const test = editor => {
  return Editor.after(editor, { path: [1, 1, 0], offset: 0 })
}

export const output = { path: [2, 0], offset: 0 }
