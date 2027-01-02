import { createEditor, Descendant } from 'slate'
import { getRangeAroundInlines } from '../src/utils/inline-edges'

const element = (type: string, ...children: object[]) => ({ type, children })
const text = (text: string) => ({ text })
const mention = element('mention', text(''))
const badge = element('badge', text('new'))

const around = (
  children: object[],
  anchor: [number[], number],
  focus: [number[], number]
) => {
  const editor = createEditor()
  const typeOf = (node: object) => (node as { type?: string }).type ?? ''
  editor.isInline = node => ['mention', 'badge'].includes(typeOf(node))
  editor.isVoid = node => ['mention', 'image'].includes(typeOf(node))
  editor.isElementReadOnly = node => typeOf(node) === 'badge'
  editor.children = children as Descendant[]
  const range = getRangeAroundInlines(editor, {
    anchor: { path: anchor[0], offset: anchor[1] },
    focus: { path: focus[0], offset: focus[1] },
  })
  return [
    [range.anchor.path, range.anchor.offset],
    [range.focus.path, range.focus.offset],
  ]
}

describe('a range around the inlines at its edges', () => {
  const line = element('paragraph', text('one'), mention, text('two'))

  it('starts before a void', () => {
    expect(around([line], [[0, 1, 0], 0], [[0, 2], 2])).toEqual([
      [[0, 0], 3],
      [[0, 2], 2],
    ])
  })

  it('ends after a void', () => {
    expect(around([line], [[0, 0], 1], [[0, 1, 0], 0])).toEqual([
      [[0, 0], 1],
      [[0, 2], 0],
    ])
  })

  it('stays backward', () => {
    expect(around([line], [[0, 2], 2], [[0, 1, 0], 0])).toEqual([
      [[0, 2], 2],
      [[0, 0], 3],
    ])
  })

  it('starts before a read-only inline', () => {
    const children = [element('paragraph', text('one'), badge, text('two'))]

    expect(around(children, [[0, 2], 2], [[0, 1, 0], 3])).toEqual([
      [[0, 2], 2],
      [[0, 0], 3],
    ])
  })

  it('stays inside a single read-only inline', () => {
    const children = [element('paragraph', text('one'), badge, text('two'))]

    expect(around(children, [[0, 1, 0], 0], [[0, 1, 0], 2])).toEqual([
      [[0, 1, 0], 0],
      [[0, 1, 0], 2],
    ])
  })

  it('stays in a void without a sibling next to it', () => {
    const children = [
      element('paragraph', mention, text('one')),
      element('paragraph', text('two'), mention),
    ]

    expect(around(children, [[0, 0, 0], 0], [[1, 1, 0], 0])).toEqual([
      [[0, 0, 0], 0],
      [[1, 1, 0], 0],
    ])
  })

  it('stays in a block void', () => {
    const children = [
      element('paragraph', text('one')),
      element('image', text('')),
      element('paragraph', text('two')),
    ]

    expect(around(children, [[1, 0], 0], [[2, 0], 1])).toEqual([
      [[1, 0], 0],
      [[2, 0], 1],
    ])
  })
})
