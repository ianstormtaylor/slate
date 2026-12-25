import assert from 'assert'
import { createEditor, Descendant, Node, Path, Transforms } from 'slate'

const block = (...children: Descendant[]) => ({ children })
const link = (...children: Descendant[]) => ({ url: 'url', children })
const linked = (text: string) =>
  block({ text: '' }, link({ text }), { text: '' })

const wrap = (
  children: Descendant[],
  at: Path,
  match?: (node: Node) => boolean
) => {
  const editor = createEditor()
  editor.isInline = node => 'url' in node
  editor.children = children
  Transforms.wrapNodes(editor, link(), { at, match })
  return editor.children
}

const wrapText = (children: Descendant[], at: Path) =>
  wrap(children, at, Node.isText)

describe('wrapping an inline at a path that contains several blocks', () => {
  it('wraps the matches of each block on their own', () => {
    assert.deepStrictEqual(
      wrapText(
        [
          block(block({ text: 'one' }), block({ text: 'two' })),
          block({ text: 'three' }),
        ],
        [0]
      ),
      [block(linked('one'), linked('two')), block({ text: 'three' })]
    )
  })

  it('wraps across blocks at different depths', () => {
    assert.deepStrictEqual(
      wrapText(
        [block(block({ text: 'one' }), block(block({ text: 'two' })))],
        [0]
      ),
      [block(linked('one'), block(linked('two')))]
    )
  })

  it('wraps in every block at the path of the editor', () => {
    assert.deepStrictEqual(
      wrapText([block({ text: 'one' }), block({ text: 'two' })], []),
      [linked('one'), linked('two')]
    )
  })

  it('wraps only the text at the path of a text node', () => {
    assert.deepStrictEqual(
      wrapText([block({ text: 'one' }, { text: 'two', bold: true })], [0, 1]),
      [block({ text: 'one' }, link({ text: 'two', bold: true }), { text: '' })]
    )
  })

  it('wraps a match in one of the blocks only once', () => {
    assert.deepStrictEqual(
      wrap(
        [block({ text: 'one' }), block({ text: 'two', bold: true })],
        [],
        n => Node.isText(n) && 'bold' in n
      ),
      [
        block({ text: 'one' }),
        block({ text: '' }, link({ text: 'two', bold: true }), { text: '' }),
      ]
    )
  })

  it('wraps the text of each block without a match', () => {
    const quote = () => block(block({ text: 'one' }), block({ text: 'two' }))
    const wrapped = block(linked('one'), linked('two'))

    assert.deepStrictEqual(wrap([quote()], [0]), [wrapped])
    assert.deepStrictEqual(wrap([quote()], []), [wrapped])
  })

  it('wraps the text of a single nested block without a match', () => {
    assert.deepStrictEqual(wrap([block(block({ text: 'one' }))], [0]), [
      block(linked('one')),
    ])
  })
})
