/** @jsx jsx */

import { Editor } from 'slate'
import { jsx } from '../../..'

export const input = (
  <editor>
    <block>
      one<inline nonSelectable>two</inline>three
    </block>
  </editor>
)

export const test = editor => {
  return Editor.before(editor, [0, 1])
}

export const output = { path: [0, 0], offset: 3 }
