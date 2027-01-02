/** @jsx jsx */
import { Editor, Element, Transforms } from 'slate'
import { jsx } from '../../..'

export const run = (editor: Editor) => {
  Transforms.setNodes(
    editor,
    { someKey: true },
    { match: n => Element.isElement(n) && !!n.a, split: true }
  )
}
export const input = (
  <editor>
    <block a>
      <block>one</block>
      <block void>
        <text>
          <cursor />
        </text>
      </block>
      <block>two</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block a>
      <block>one</block>
    </block>
    <block a someKey>
      <block void>
        <text>
          <cursor />
        </text>
      </block>
    </block>
    <block a>
      <block>two</block>
    </block>
  </editor>
)
