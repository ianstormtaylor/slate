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
    <block new>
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
      </block>
    </block>
    <block a>
      <block>two</block>
    </block>
  </editor>
)
