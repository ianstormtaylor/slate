import assert from 'assert'
import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Location,
  Node,
  Transforms,
} from 'slate'

type Block = { type: string; children: Child[]; changed?: true }
type Child = Block | { text: string }

const element =
  (type: string) =>
  (...children: Child[]): Block => ({ type, children })

const list = element('list')
const quote = element('quote')
const cell = element('cell')
const p = element('paragraph')
const wrapper = element('wrapper')
const image = element('image')({ text: '' })
const mention = element('mention')({ text: '' })
const a = { text: 'a' }
const b = { text: 'b' }
const one = p({ text: 'one' })
const two = p({ text: 'two' })
const three = p({ text: 'three' })
const empty = { text: '' }

const changed = (block: Block): Block => ({ ...block, changed: true })

const setup = (children: Block[]) => {
  const editor = createEditor()
  const isType = (type: string) => (node: Element) =>
    (node as Block).type === type
  editor.isVoid = node => isType('image')(node) || isType('mention')(node)
  editor.isInline = isType('mention')
  editor.isIsolated = isType('cell')
  editor.children = JSON.parse(JSON.stringify(children)) as Descendant[]
  return editor
}

const matchType = (type: string) => (node: Node) =>
  Element.isElement(node) && (node as Block).type === type

const setNodes = (
  children: Block[],
  at: Location,
  type: string,
  options: { mode?: 'highest' | 'lowest'; voids?: boolean } = {}
) => {
  const editor = setup(children)
  Transforms.setNodes(editor, { changed: true } as Partial<Element>, {
    at: Editor.range(editor, at),
    match: matchType(type),
    split: true,
    ...options,
  })
  return editor.children
}

describe('splitting beside a void', () => {
  it('splits a parent above the block that only contains the void', () => {
    assert.deepStrictEqual(
      setNodes([list(one, quote(image), two)], [0, 1, 0], 'list'),
      [list(one), changed(list(quote(image))), list(two)]
    )
  })

  it('splits every level up to the highest match', () => {
    assert.deepStrictEqual(
      setNodes([quote(quote(image, two), three)], [0, 0, 0], 'quote', {
        mode: 'highest',
      }),
      [changed(quote(quote(image))), quote(quote(two), three)]
    )
  })

  it('splits every level when there are nodes before the nested match', () => {
    assert.deepStrictEqual(
      setNodes([quote(one, quote(image, two), three)], [0, 1, 0], 'quote', {
        mode: 'highest',
      }),
      [quote(one), changed(quote(quote(image))), quote(quote(two), three)]
    )
  })

  it('does not split an isolated element below the match', () => {
    assert.deepStrictEqual(
      setNodes([list(cell(image, one), two)], [0, 0, 0], 'list'),
      [changed(list(cell(image, one), two))]
    )
  })

  it('splits an isolated element that matches', () => {
    assert.deepStrictEqual(setNodes([cell(one, image, two)], [0, 1], 'cell'), [
      cell(one),
      changed(cell(image)),
      cell(two),
    ])
  })

  it('splits the block of an inline void at the end of the void', () => {
    assert.deepStrictEqual(
      setNodes(
        [p(a, mention, b)],
        {
          anchor: { path: [0, 1, 0], offset: 0 },
          focus: { path: [0, 2], offset: 1 },
        },
        'paragraph'
      ),
      [changed(p(a, mention, empty)), changed(p(b))]
    )
  })

  it('splits after the void with voids: true', () => {
    assert.deepStrictEqual(
      setNodes([list(one, image, two)], [0, 1], 'list', { voids: true }),
      [changed(list(one, image)), list(two)]
    )
  })

  it('keeps the nested match whole with voids: true', () => {
    assert.deepStrictEqual(
      setNodes([quote(list(image, two))], [0, 0, 0], 'quote', { voids: true }),
      [changed(quote(list(image, two)))]
    )
  })

  it('wraps the whole match with voids: true', () => {
    const editor = setup([list(image, two)])
    Transforms.wrapNodes(editor, wrapper() as Element, {
      at: Editor.range(editor, [0, 0]),
      match: matchType('list'),
      split: true,
      voids: true,
    })
    assert.deepStrictEqual(editor.children, [wrapper(list(image, two))])
  })

  it('splits before a block when the cursor is before its inline void', () => {
    assert.deepStrictEqual(
      setNodes(
        [list(one, p(empty, mention, b))],
        { path: [0, 1, 0], offset: 0 },
        'list'
      ),
      [list(one), changed(list(p(empty, mention, b)))]
    )
  })
})
