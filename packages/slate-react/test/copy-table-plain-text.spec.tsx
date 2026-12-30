import React from 'react'
import { createEditor, Descendant, Editor, Element, Transforms } from 'slate'
import { act, render } from '@testing-library/react'
import {
  Editable,
  ReactEditor,
  RenderElementProps,
  Slate,
  withReact,
} from '../src'

const node = (type: string, children: Descendant[]): Element =>
  ({ type, children }) as Element
const paragraph = (text: string) => node('p', [{ text }])
const row = (...cells: Descendant[][]) =>
  node(
    'tr',
    cells.map(children => node('td', children))
  )

const renderElement = ({
  attributes,
  children,
  element,
}: RenderElementProps) => {
  switch ((element as Element & { type: string }).type) {
    case 'table':
      return (
        <table>
          <tbody {...attributes}>{children}</tbody>
        </table>
      )
    case 'tr':
      return <tr {...attributes}>{children}</tr>
    case 'td':
      return <td {...attributes}>{children}</td>
    case 'ul':
      return <ul {...attributes}>{children}</ul>
    case 'li':
      return <li {...attributes}>{children}</li>
    case 'div':
      return <div {...attributes}>{children}</div>
    default:
      return <p {...attributes}>{children}</p>
  }
}

const copy = (initialValue: Descendant[], from: number[] = [], to = from) => {
  const editor = withReact(createEditor())
  render(
    <Slate editor={editor} initialValue={initialValue}>
      <Editable renderElement={renderElement} />
    </Slate>
  )
  act(() => Transforms.select(editor, Editor.range(editor, from, to)))
  const data: Record<string, string> = {}
  ReactEditor.setFragmentData(editor, {
    setData: (type: string, value: string) => {
      data[type] = value
    },
  } as unknown as DataTransfer)
  return data['text/plain']
}

describe('copying tables as plain text', () => {
  it.each([
    { label: 'text', cell: (text: string): Descendant[] => [{ text }] },
    { label: 'a paragraph', cell: (text: string) => [paragraph(text)] },
  ])('separates cells holding $label with tabs', ({ cell }) => {
    const table = node('table', [
      row(cell('a'), cell(''), cell('c')),
      row(cell('d'), cell('e'), cell('')),
    ])
    expect(copy([paragraph('before'), table, paragraph('after')])).toBe(
      'before\na\t\tc\nd\te\t\nafter\n'
    )
  })

  it('keeps the lines of a cell with several paragraphs', () => {
    const table = node('table', [
      row([paragraph('a'), paragraph('b')], [paragraph('c')]),
    ])
    expect(copy([table])).toBe('a\nb\tc\n')
  })

  it('keeps the columns when a cell holds a list', () => {
    const list = node('ul', [
      node('li', [{ text: 'x' }]),
      node('li', [{ text: 'y' }]),
    ])
    expect(copy([node('table', [row([list], [{ text: 'b' }])])])).toBe(
      'x\ny\tb\n'
    )
    expect(copy([node('table', [row([{ text: 'b' }], [list])])])).toBe(
      'b\tx\ny\n'
    )
  })

  it('keeps the columns when paragraphs are wrapped in a div', () => {
    const table = node('table', [
      row([node('div', [paragraph('a')])], [node('div', [paragraph('b')])]),
      row([node('div', [paragraph('c')])], [node('div', [paragraph('d')])]),
    ])
    expect(copy([table])).toBe('a\tb\nc\td\n')
  })

  it('separates only the selected cells', () => {
    const table = node('table', [
      row([{ text: 'a' }], [{ text: 'b' }], [{ text: 'c' }]),
    ])
    expect(copy([table], [0, 0, 0], [0, 0, 1]).trimEnd()).toBe('a\tb')
  })

  it('does not add a tab to the text of one cell', () => {
    const table = node('table', [row([{ text: 'a' }], [{ text: 'b' }])])
    expect(copy([table], [0, 0, 0])).toBe('a')
  })
})
