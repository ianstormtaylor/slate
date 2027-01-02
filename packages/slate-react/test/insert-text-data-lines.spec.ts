import {
  createEditor,
  Descendant,
  Editor,
  Element,
  Node,
  Range,
  Transforms,
} from 'slate'
import { withReact } from '../src'

const dataTransfer = (text: string) =>
  ({
    getData: (type: string) => (type === 'text/plain' ? text : ''),
  }) as unknown as DataTransfer

const pastePerLine = (editor: Editor, text: string) => {
  text.split(/\r\n|\r|\n/).forEach((line, index) => {
    if (index > 0) {
      Transforms.splitNodes(editor, { always: true })
    }
    editor.insertText(line)
  })
}

type Fixture = {
  name: string
  children: object[]
  selection: Range
  marks?: Record<string, unknown>
}

const caret = (path: number[], offset: number): Range => ({
  anchor: { path, offset },
  focus: { path, offset },
})

const fixtures: Fixture[] = [
  {
    name: 'an empty paragraph',
    children: [{ type: 'paragraph', children: [{ text: '' }] }],
    selection: caret([0, 0], 0),
  },
  {
    name: 'the middle of a paragraph followed by another block',
    children: [
      { type: 'heading', children: [{ text: 'before after' }] },
      { type: 'paragraph', children: [{ text: 'next' }] },
    ],
    selection: caret([0, 0], 7),
  },
  {
    name: 'a bold leaf between plain leaves',
    children: [
      {
        type: 'paragraph',
        children: [{ text: 'a' }, { text: 'bold', bold: true }, { text: 'z' }],
      },
    ],
    selection: caret([0, 1], 2),
  },
  {
    name: 'a caret with pending marks',
    children: [{ type: 'paragraph', children: [{ text: 'plain' }] }],
    selection: caret([0, 0], 5),
    marks: { italic: true },
  },
  {
    name: 'a paragraph nested in a list item',
    children: [
      {
        type: 'list',
        children: [
          {
            type: 'item',
            children: [{ type: 'paragraph', children: [{ text: 'one' }] }],
          },
        ],
      },
    ],
    selection: caret([0, 0, 0, 0], 1),
  },
  {
    name: 'an expanded selection across blocks',
    children: [
      { type: 'paragraph', children: [{ text: 'first' }] },
      { type: 'paragraph', children: [{ text: 'second' }] },
    ],
    selection: {
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [1, 0], offset: 3 },
    },
  },
  {
    name: 'a caret inside a link',
    children: [
      {
        type: 'paragraph',
        children: [
          { text: 'go ' },
          { type: 'link', children: [{ text: 'here' }] },
          { text: '' },
        ],
      },
    ],
    selection: caret([0, 1, 0], 2),
  },
]

const texts = [
  'single line',
  'one\ntwo',
  'one\ntwo\nthree\nfour',
  'windows\r\nline\r\nendings',
  'old mac\rendings\r',
  '\n\nblank\n\nlines\n',
  '\n',
]

const differsFromLineByLine = (fixture: Fixture, text: string) =>
  text.includes('\n') || text.includes('\r')
    ? fixture.marks !== undefined && /^[\r\n]/.test(text)
    : false

describe('insertTextData with several lines', () => {
  for (const fixture of fixtures) {
    for (const text of texts.filter(t => !differsFromLineByLine(fixture, t))) {
      test(`matches line-by-line pasting of ${JSON.stringify(text)} into ${
        fixture.name
      }`, () => {
        const create = () => {
          const editor = withReact(createEditor())
          editor.isInline = element =>
            (element as { type?: string }).type === 'link'
          editor.children = JSON.parse(JSON.stringify(fixture.children))
          editor.selection = JSON.parse(JSON.stringify(fixture.selection))
          editor.marks = fixture.marks ? { ...fixture.marks } : null
          return editor
        }
        const expected = create()
        pastePerLine(expected, text)
        const actual = create()
        actual.insertTextData(dataTransfer(text))

        expect(actual.children).toEqual(expected.children)
        expect(actual.selection).toEqual(expected.selection)
      })
    }
  }

  test('keeps every pasted line inside a link', () => {
    const editor = withReact(createEditor())
    editor.isInline = element => (element as { type?: string }).type === 'link'
    editor.children = [
      {
        type: 'paragraph',
        children: [
          { text: 'go ' },
          { type: 'link', url: 'x', children: [{ text: 'here' }] },
          { text: '' },
        ],
      } as Descendant,
    ]
    editor.selection = caret([0, 1, 0], 2)

    editor.insertTextData(dataTransfer('one\ntwo\nthree'))

    expect(editor.children).toEqual([
      {
        type: 'paragraph',
        children: [
          { text: 'go ' },
          { type: 'link', url: 'x', children: [{ text: 'heone' }] },
          { text: '' },
        ],
      },
      {
        type: 'paragraph',
        children: [
          { text: '' },
          { type: 'link', url: 'x', children: [{ text: 'two' }] },
          { text: '' },
        ],
      },
      {
        type: 'paragraph',
        children: [
          { text: '' },
          { type: 'link', url: 'x', children: [{ text: 'threere' }] },
          { text: '' },
        ],
      },
    ])
    expect(editor.selection).toEqual(caret([2, 1, 0], 5))
  })

  for (const [name, end, offset] of [
    ['an image', [1, 0], 0],
    ['text', [2, 0], 3],
  ] as const) {
    test(`pastes plain blocks over a selection from an image to ${name}`, () => {
      const editor = withReact(createEditor())
      editor.isVoid = element => (element as { type?: string }).type === 'image'
      editor.children = [
        { type: 'image', url: 'a', children: [{ text: '' }] },
        { type: 'image', url: 'b', children: [{ text: '' }] },
        { type: 'paragraph', children: [{ text: 'end' }] },
        { type: 'paragraph', children: [{ text: 'last' }] },
      ] as Descendant[]
      editor.selection = {
        anchor: { path: [0, 0], offset: 0 },
        focus: { path: [...end], offset },
      }

      editor.insertTextData(dataTransfer('one\ntwo'))

      expect(
        editor.children.map(node => Editor.isVoid(editor, node as Element))
      ).not.toContain(true)
      expect(editor.children.map(node => Node.string(node))).toEqual(
        name === 'text' ? ['one', 'two', 'last'] : ['one', 'two', 'end', 'last']
      )
      expect(editor.selection).toEqual(caret([1, 0], 3))
    })
  }

  test('applies pending marks to every pasted line', () => {
    const editor = withReact(createEditor())
    editor.children = [
      { type: 'paragraph', children: [{ text: 'plain' }] } as Descendant,
    ]
    editor.selection = caret([0, 0], 5)
    editor.marks = { italic: true }

    editor.insertTextData(dataTransfer('\nnext'))

    expect(editor.children).toEqual([
      { type: 'paragraph', children: [{ text: 'plain' }] },
      { type: 'paragraph', children: [{ text: 'next', italic: true }] },
    ])
  })

  test('applies one operation per pasted line', () => {
    const editor = withReact(createEditor())
    editor.children = [
      { type: 'paragraph', children: [{ text: '' }] } as Descendant,
    ]
    editor.selection = caret([0, 0], 0)
    const lines = Array.from({ length: 1000 }, (_, i) => `line ${i}`)
    const { apply } = editor
    let operations = 0
    editor.apply = operation => {
      operations++
      apply(operation)
    }

    editor.insertTextData(dataTransfer(lines.join('\n')))

    expect(editor.children).toHaveLength(1000)
    expect(operations).toBeLessThan(1010)
  })

  test('pastes separate paragraphs over a range ending in a cell', () => {
    const editor = withReact(createEditor())
    editor.isIsolated = element =>
      (element as { type?: string }).type === 'cell'
    editor.children = [
      { type: 'paragraph', children: [{ text: 'ab' }] },
      { type: 'cell', children: [{ text: 'cd' }] },
    ] as Descendant[]
    editor.selection = {
      anchor: { path: [0, 0], offset: 1 },
      focus: { path: [1, 0], offset: 1 },
    }

    editor.insertTextData(dataTransfer('one\ntwo'))

    expect(editor.children).toEqual([
      { type: 'paragraph', children: [{ text: 'aone' }] },
      { type: 'paragraph', children: [{ text: 'two' }] },
      { type: 'cell', children: [{ text: 'd' }] },
    ])
    expect(editor.selection).toEqual(caret([1, 0], 3))
  })

  test.each([
    [
      'text',
      [{ text: 'abcd' }],
      [0, 0, 1, 0],
      [{ text: 'abone\ntwo\nthreecd' }],
    ],
    [
      'a link',
      [
        { text: '' },
        { type: 'link', children: [{ text: 'abcd' }] },
        { text: '' },
      ],
      [0, 0, 1, 1, 0],
      [
        { text: '' },
        { type: 'link', children: [{ text: 'abone\ntwo\nthreecd' }] },
        { text: '' },
      ],
    ],
  ])(
    'keeps the lines in one cell when it is isolated: %s',
    (_, children, path, expected) => {
      const table = (cell: object[]) => [
        {
          type: 'table',
          children: [
            {
              type: 'row',
              children: [
                { type: 'cell', children: [{ text: 'Berlin' }] },
                { type: 'cell', children: cell },
              ],
            },
          ],
        },
      ]
      const editor = withReact(createEditor())
      editor.isInline = element => (element as any).type === 'link'
      editor.isIsolated = element => (element as any).type === 'cell'
      editor.children = table(children) as Descendant[]
      editor.selection = caret(path, 2)

      editor.insertTextData(dataTransfer('one\ntwo\nthree'))

      expect(editor.children).toEqual(table(expected))
      expect(editor.selection).toEqual(caret(path, 15))
    }
  )
})
