/** @jsx jsx */
import { Editor, Element, Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor: Editor) => {
  Transforms.wrapNodes(editor, <block new />, {
    match: n => Element.isElement(n) && !!n.a,
    split: true,
  })
}
export const input = (
  <editor>
    <block a>
      <block>one</block>
      <block>
        <cursor />
        two
      </block>
      <block>three</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block a>
      <block>one</block>
    </block>
    <block new>
      <block a>
        <block>
          <cursor />
          two
        </block>
        <block>three</block>
      </block>
    </block>
  </editor>
)
