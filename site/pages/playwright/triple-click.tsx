import React, { useState } from 'react'
import { createEditor, Descendant } from 'slate'
import { Editable, RenderElementProps, Slate, withReact } from 'slate-react'

const values = ['alpha', 'beta', 'gamma']

const EditorFixture = ({ isolated }: { isolated: boolean }) => {
  const [editor] = useState(() => {
    const editor = withReact(createEditor())
    editor.isIsolated = () => isolated
    return editor
  })
  return (
    <Slate
      editor={editor}
      initialValue={values.map(
        (text): Descendant => ({ type: 'paragraph', children: [{ text }] })
      )}
    >
      <Editable aria-label={isolated ? 'Isolated' : 'Slate'} />
    </Slate>
  )
}

const renderVoidElement = ({
  attributes,
  children,
  element,
}: RenderElementProps) => (
  <div {...attributes}>
    {element.type === 'image' && <div contentEditable={false}>image</div>}
    {children}
  </div>
)

const VoidFixture = () => {
  const [editor] = useState(() => {
    const editor = withReact(createEditor())
    editor.isVoid = element => element.type === 'image'
    return editor
  })
  return (
    <Slate
      editor={editor}
      initialValue={[
        { type: 'paragraph', children: [{ text: 'alpha' }] },
        { type: 'image', url: '', children: [{ text: '' }] },
      ]}
    >
      <Editable aria-label="Void" renderElement={renderVoidElement} />
    </Slate>
  )
}

export default function TripleClickFixture() {
  return (
    <div style={{ lineHeight: '32px', padding: '32px' }}>
      <div
        role="textbox"
        aria-label="Native"
        contentEditable
        suppressContentEditableWarning
      >
        {values.map(text => (
          <div key={text}>{text}</div>
        ))}
      </div>
      <EditorFixture isolated={false} />
      <EditorFixture isolated />
      <VoidFixture />
    </div>
  )
}
