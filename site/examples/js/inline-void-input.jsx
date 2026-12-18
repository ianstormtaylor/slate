import React, { useMemo, useState } from 'react'
import { createEditor } from 'slate'
import { Editable, Slate, withReact } from 'slate-react'

const withInlineVoids = editor => {
  const { isInline, isVoid } = editor
  editor.isInline = element =>
    element.type === 'editable-void' ? true : isInline(element)
  editor.isVoid = element =>
    element.type === 'editable-void' ? true : isVoid(element)
  return editor
}

const Field = ({ attributes, children }) => {
  const [value, setValue] = useState('')
  return (
    <span {...attributes}>
      <span contentEditable={false}>
        <input
          aria-label="Field"
          value={value}
          onChange={event => setValue(event.target.value)}
        />
      </span>
      {children}
    </span>
  )
}

const renderElement = props =>
  props.element.type === 'editable-void' ? (
    <Field {...props} />
  ) : (
    <p {...props.attributes}>{props.children}</p>
  )

const InlineVoidInputExample = () => {
  const editor = useMemo(() => withInlineVoids(withReact(createEditor())), [])
  return (
    <Slate editor={editor} initialValue={initialValue}>
      <Editable renderElement={renderElement} />
    </Slate>
  )
}

const initialValue = [
  {
    type: 'paragraph',
    children: [
      { text: 'Before ' },
      { type: 'editable-void', children: [{ text: '' }] },
      { text: ' after' },
    ],
  },
]

export default InlineVoidInputExample
