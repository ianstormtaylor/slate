import React from 'react'
import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Path,
  Transforms,
} from 'slate'
import { act, render } from '@testing-library/react'
import { Editable, RenderElementProps, Slate, withReact } from '../src'

const node = (type: string, children: Descendant[]): Element =>
  ({ type, children }) as Element
const cell = (text: string) => node('td', [{ text }])
const table = () =>
  node('table', [
    node('tr', [cell('a'), cell('b'), cell('c')]),
    node('tr', [cell('d'), cell('e'), cell('f')]),
  ])
const nestedTable = () =>
  node('table', [
    node('tr', [node('td', [node('p', [{ text: 'outer' }]), table()])]),
  ])

const renderElement = ({
  attributes,
  children,
  element,
}: RenderElementProps) => {
  const { type } = element as Element & { type: string }
  switch (type) {
    case 'table':
      return (
        <table>
          <tbody {...attributes}>{children}</tbody>
        </table>
      )
    case 'header-table':
      return (
        <table>
          <thead {...attributes}>{children}</thead>
        </table>
      )
    case 'footer-table':
      return (
        <table>
          <tfoot {...attributes}>{children}</tfoot>
        </table>
      )
    case 'tr':
      return <tr {...attributes}>{children}</tr>
    case 'td':
      return <td {...attributes}>{children}</td>
    default:
      return <p {...attributes}>{children}</p>
  }
}

const copy = (initialValue: Descendant[], at: Path = [], to?: Path) => {
  const editor = withReact(createEditor())
  render(
    <Slate editor={editor} initialValue={initialValue}>
      <Editable renderElement={renderElement} />
    </Slate>
  )
  act(() => Transforms.select(editor, Editor.range(editor, at, to)))
  const data: Record<string, string> = {}
  editor.setFragmentData({
    getData: type => data[type] || '',
    setData: (type, value) => {
      data[type] = value
    },
  } as DataTransfer)
  const html = document.createElement('div')
  html.innerHTML = data['text/html']
  return { html, data, fragment: editor.getFragment() }
}

const rows = (html: HTMLElement) =>
  Array.from(html.querySelectorAll('table > tbody > tr'), row =>
    Array.from(row.querySelectorAll('td'), cell => cell.textContent)
  )

describe('copying tables as HTML', () => {
  it('keeps the table around copied rows', () => {
    const { html, data, fragment } = copy([table()])
    expect(rows(html)).toEqual([
      ['a', 'b', 'c'],
      ['d', 'e', 'f'],
    ])
    expect(
      JSON.parse(decodeURIComponent(atob(data['application/x-slate-fragment'])))
    ).toEqual(fragment)
    expect(html.querySelector('[data-slate-fragment]')).not.toBeNull()
  })

  it('keeps the header around copied header rows', () => {
    const rows = [node('tr', [cell('a')]), node('tr', [cell('b')])]
    const { html } = copy([node('header-table', rows)])
    expect(html.querySelectorAll('table > thead > tr')).toHaveLength(2)
  })

  it('keeps the footer around copied footer rows', () => {
    const rows = [node('tr', [cell('a')]), node('tr', [cell('b')])]
    const { html } = copy([node('footer-table', rows)])
    expect(html.querySelectorAll('table > tfoot > tr')).toHaveLength(2)
  })

  it('keeps the table around cells of one row', () => {
    const { html } = copy([table()], [0, 0, 0], [0, 0, 1])
    expect(rows(html)).toEqual([['a', 'b']])
  })

  it('does not wrap the text of one cell in a table', () => {
    const { html } = copy([table()], [0, 0, 0])
    expect(html.querySelector('table, tr, td')).toBeNull()
    expect(html.textContent).toBe('a')
  })

  it('does not duplicate the table when copying surrounding blocks', () => {
    const { html } = copy([
      node('p', [{ text: 'before' }]),
      table(),
      node('p', [{ text: 'after' }]),
    ])
    expect(html.querySelectorAll('table')).toHaveLength(1)
    expect(html.textContent).toBe('beforeabcdefafter')
  })

  it('leaves out the outer table when copying a nested table', () => {
    const { html } = copy([nestedTable()], [0, 0, 0, 1])
    expect(html.querySelectorAll('table')).toHaveLength(1)
    expect(rows(html)).toEqual([
      ['a', 'b', 'c'],
      ['d', 'e', 'f'],
    ])
  })

  it('does not add an outer table when copying blocks in one cell', () => {
    const { html } = copy([nestedTable()], [0, 0, 0])
    expect(html.querySelectorAll('table')).toHaveLength(1)
    expect(html.textContent).toBe('outerabcdef')
  })
})
