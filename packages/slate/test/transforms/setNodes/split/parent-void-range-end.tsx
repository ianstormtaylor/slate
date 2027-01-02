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
      <block>
        <anchor />
        one
      </block>
      <block void>
        <text>
          <focus />
        </text>
      </block>
      <block>two</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block a someKey>
      <block>
        <anchor />
        one
      </block>
      <block void>
        <text>
          <focus />
        </text>
      </block>
    </block>
    <block a>
      <block>two</block>
    </block>
  </editor>
)
