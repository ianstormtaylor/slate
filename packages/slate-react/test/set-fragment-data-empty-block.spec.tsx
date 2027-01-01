import React from 'react'
import { createEditor, Descendant, Editor, Range, Transforms } from 'slate'
import { render, act } from '@testing-library/react'
import { Slate, withReact, Editable, ReactEditor } from '../src'

const clipboard = () => {
  const data: Record<string, string> = {}
  return {
    data,
    transfer: {
      setData: (type: string, value: string) => {
        data[type] = value
      },
    } as unknown as DataTransfer,
  }
}

const copy = (
  initialValue: Descendant[],
  selection?: Range,
  renderElement?: React.ComponentProps<typeof Editable>['renderElement']
) => {
  const editor = withReact(createEditor())
  render(
    <Slate editor={editor} initialValue={initialValue}>
      <Editable renderElement={renderElement} />
    </Slate>
  )

  act(() => {
    Transforms.select(editor, selection ?? Editor.range(editor, []))
  })

  const { data, transfer } = clipboard()
  ReactEditor.setFragmentData(editor, transfer)
  return data
}

const lines = (...texts: string[]): Descendant[] =>
  texts.map(text => ({ children: [{ text }] }))

describe('setFragmentData', () => {
  it('keeps an empty block as a line break in the copied HTML', () => {
    const editor = withReact(createEditor())
    render(
      <Slate
        editor={editor}
        initialValue={[
          { children: [{ text: 'before' }] },
          { children: [{ text: '' }] },
          { children: [{ text: 'after' }] },
        ]}
      >
        <Editable />
      </Slate>
    )

    act(() => {
      Transforms.select(editor, Editor.range(editor, []))
    })

    const { data, transfer } = clipboard()
    ReactEditor.setFragmentData(editor, transfer)

    const html = document.createElement('div')
    html.innerHTML = data['text/html']
    const emptyBlock = html.querySelector('[data-slate-zero-width="n"]')
    expect(emptyBlock?.innerHTML).toBe('<br>')
    expect(data['text/plain']).toBe('before\n\nafter\n')
  })

  it('copies one blank line per empty block as plain text', () => {
    expect(copy(lines('a', '', '', 'b'))['text/plain']).toBe('a\n\n\nb\n')
  })

  it('keeps a soft line break inside a block', () => {
    expect(copy(lines('a\nb'))['text/plain']).toBe('a\nb')
  })

  it.each([
    ['whole blocks', undefined, ['one<br>two  three', 'four']],
    [
      'a part of one text',
      {
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 9 },
      },
      ['ne<br>two  '],
    ],
  ])(
    'keeps line breaks and spaces in the HTML of %s',
    (_, selection, expected) => {
      const data = copy(lines('one\ntwo  three', 'four'), selection)
      const html = document.createElement('div')
      html.innerHTML = data['text/html']
      const strings = Array.from(
        html.querySelectorAll<HTMLElement>('[style*="white-space: pre-wrap"]')
      )
      expect(strings.map(string => string.innerHTML)).toEqual(expected)
    }
  )

  it('keeps the line breaks of a code block as text', () => {
    const data = copy(
      lines('if (a) {\n  b()\n}', 'c()'),
      undefined,
      ({ attributes, children }) => (
        <pre {...attributes}>
          <code>{children}</code>
        </pre>
      )
    )
    const html = document.createElement('div')
    html.innerHTML = data['text/html']
    const blocks = Array.from(html.querySelectorAll('code'))

    expect(blocks.map(block => block.textContent)).toEqual([
      'if (a) {\n  b()\n}',
      'c()',
    ])
  })
})
