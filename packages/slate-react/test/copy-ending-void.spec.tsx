import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Descendant, Editor, Transforms } from 'slate'
import { Editable, Slate, withReact } from '../src'

describe('copying a range ending in a void', () => {
  for (const inline of [false, true]) {
    it(`restores the trailing ${
      inline ? 'mention' : 'image'
    } from HTML alone`, async () => {
      const editor = withReact(createEditor())
      editor.isVoid = element => 'id' in element
      editor.isInline = element => inline && editor.isVoid(element)
      const text = { text: 'before' }
      const token = { id: '42', children: [{ text: '' }] }
      const value: Descendant[] = inline
        ? [{ children: [text, token, { text: '' }] }]
        : [{ children: [text] }, token]
      render(
        <Slate editor={editor} initialValue={value}>
          <Editable
            renderElement={({ attributes, children, element }) =>
              editor.isVoid(element) ? (
                <span {...attributes} contentEditable={false}>
                  {children}
                  {inline ? '@Kim' : 'photo'}
                </span>
              ) : (
                <p {...attributes}>{children}</p>
              )
            }
          />
        </Slate>
      )
      await act(async () => {
        const start = Editor.start(editor, [])
        const end = Editor.end(editor, inline ? [0, 1] : [1])
        Transforms.select(
          editor,
          inline ? { anchor: end, focus: start } : { anchor: start, focus: end }
        )
      })

      const data: Record<string, string> = {}
      editor.setFragmentData({
        getData: type => data[type] ?? '',
        setData: (type, value) => {
          data[type] = value
        },
      } as DataTransfer)

      const label = inline ? '@Kim' : 'photo'
      expect(data['text/html']).toContain(label)
      expect(data['text/plain']).toBe(inline ? 'before@Kim' : 'before\nphoto')

      const target = withReact(createEditor())
      target.isVoid = editor.isVoid
      target.isInline = editor.isInline
      target.children = [{ children: [{ text: '' }] }]
      Transforms.select(target, Editor.start(target, []))
      const html = {
        getData: (type: string) => (type === 'text/html' ? data[type] : ''),
      }
      expect(target.insertFragmentData(html as DataTransfer)).toBe(true)
      expect(target.children).toEqual(value)
    })
  }
})
