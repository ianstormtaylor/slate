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
      <block void>
        <text>
          <anchor />
        </text>
      </block>
      <block>
        one
        <focus />
      </block>
      <block>two</block>
    </block>
  </editor>
)
export const output = (
  <editor>
    <block a someKey>
      <block void>
        <text>
          <anchor />
        </text>
      </block>
      <block>
        one
        <focus />
      </block>
    </block>
    <block a>
      <block>two</block>
    </block>
  </editor>
)
