import React from 'react'
import {
  DecoratedRange,
  Node,
  NodeEntry,
  Path,
  createEditor as slateCreateEditor,
  Editor,
  Text,
  Transforms,
} from 'slate'
import { act, render } from '@testing-library/react'
import {
  Slate,
  withReact,
  Editable,
  RenderLeafProps,
  ReactEditor,
} from '../src'

const renderLeaf = ({ leaf, attributes, children }: RenderLeafProps) => {
  const decorations = Object.keys(Node.extractProps(leaf)).sort()

  return (
    <span {...attributes} data-decorations={JSON.stringify(decorations)}>
      {children}
    </span>
  )
}

interface DecorateConfig {
  path: Path
  decorations: (node: Node) => (DecoratedRange & Record<string, unknown>)[]
}

const decoratePaths =
  (editor: ReactEditor, configs: DecorateConfig[]) =>
  ([node, path]: NodeEntry): DecoratedRange[] => {
    // Validate that decorate was called with a node matching the path
    if (Node.get(editor, path) !== node) {
      throw new Error('decorate was called with an incorrect node entry')
    }

    const matchingConfig = configs.find(({ path: p }) => Path.equals(path, p))
    if (!matchingConfig) return []

    return matchingConfig.decorations(node)
  }

const getDecoratedLeaves = (
  editor: ReactEditor,
  path: Path
): { text: string; decorations: string[] }[] => {
  const text = ReactEditor.toDOMNode(editor, Node.leaf(editor, path))
  const leaves = Array.from(text.children) as HTMLElement[]

  return leaves.map(leaf => ({
    text: leaf.textContent!,
    decorations: JSON.parse(leaf.dataset.decorations!),
  }))
}

// Pad children arrays with additional nodes to test whether decorations work
// correctly on chunked children
const otherNodes = () =>
  Array.from({ length: 7 }, () => ({ children: [{ text: '' }] }))

describe('decorations', () => {
  const withChunking = (chunking: boolean) => {
    const createEditor = () => {
      const editor = withReact(slateCreateEditor())

      if (chunking) {
        editor.getChunkSize = () => 2
      }

      return editor
    }

    describe('decorating initial value', () => {
      for (const scenario of [
        {
          name: 'ignores a range for a sibling text',
          anchor: { path: [0, 0], offset: 1 },
          focus: { path: [0, 0], offset: 3 },
          expected: [{ text: 'middle', decorations: [] }],
        },
        {
          name: 'clips a range starting in an earlier text',
          anchor: { path: [0, 0], offset: 4 },
          focus: { path: [0, 1], offset: 2 },
          expected: [
            { text: 'mi', decorations: ['bold'] },
            { text: 'ddle', decorations: [] },
          ],
        },
        {
          name: 'clips a backward range ending in a later text',
          anchor: { path: [0, 2], offset: 1 },
          focus: { path: [0, 1], offset: 4 },
          expected: [
            { text: 'midd', decorations: [] },
            { text: 'le', decorations: ['bold'] },
          ],
        },
        {
          name: 'clips a range spanning the entire text',
          anchor: { path: [0, 0], offset: 4 },
          focus: { path: [0, 2], offset: 1 },
          expected: [{ text: 'middle', decorations: ['bold'] }],
        },
        {
          name: 'preserves a collapsed decoration at the start',
          anchor: { path: [0, 1], offset: 0 },
          focus: { path: [0, 1], offset: 0 },
          expected: [
            { text: '\uFEFF', decorations: ['bold'] },
            { text: 'middle', decorations: [] },
          ],
        },
        {
          name: 'preserves a collapsed decoration at the end',
          anchor: { path: [0, 1], offset: 6 },
          focus: { path: [0, 1], offset: 6 },
          expected: [
            { text: 'middle', decorations: [] },
            { text: '\uFEFF', decorations: ['bold'] },
          ],
        },
      ]) {
        it(scenario.name, () => {
          const editor = createEditor()
          const initialValue = [
            {
              children: [
                { text: 'before' },
                { text: 'middle' },
                { text: 'after' },
              ],
            },
            ...otherNodes(),
          ]
          const decorate = decoratePaths(editor, [
            {
              path: [0, 1],
              decorations: () => [
                { anchor: scenario.anchor, focus: scenario.focus, bold: true },
              ],
            },
          ])

          render(
            <Slate editor={editor} initialValue={initialValue}>
              <Editable decorate={decorate} renderLeaf={renderLeaf} />
            </Slate>
          )

          expect(getDecoratedLeaves(editor, [0, 1])).toEqual(scenario.expected)
          expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
            { text: 'before', decorations: [] },
          ])
          expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
            { text: 'after', decorations: [] },
          ])
        })
      }

      it('decorates part of a single text node', () => {
        const editor = createEditor()

        const initialValue = [
          { children: [{ text: 'Hello world!' }] },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0, 0],
            decorations: () => [
              {
                anchor: { path: [0, 0], offset: 6 },
                focus: { path: [0, 0], offset: 11 },
                bold: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'Hello ', decorations: [] },
          { text: 'world', decorations: ['bold'] },
          { text: '!', decorations: [] },
        ])
      })

      it('decorates an entire text node', () => {
        const editor = createEditor()

        const initialValue = [
          {
            children: [{ text: 'before' }, { text: 'bold' }, { text: 'after' }],
          },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0, 1],
            decorations: () => [
              {
                ...Editor.range(editor, [0, 1]),
                bold: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'before', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: 'bold', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
          { text: 'after', decorations: [] },
        ])
      })

      it('applies multiple overlapping decorations in a single text node', () => {
        const editor = createEditor()

        const initialValue = [
          { children: [{ text: 'Hello world!' }] },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0, 0],
            decorations: () => [
              {
                anchor: { path: [0, 0], offset: 0 },
                focus: { path: [0, 0], offset: 11 },
                bold: true,
              },
              {
                anchor: { path: [0, 0], offset: 6 },
                focus: { path: [0, 0], offset: 12 },
                italic: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'Hello ', decorations: ['bold'] },
          { text: 'world', decorations: ['bold', 'italic'] },
          { text: '!', decorations: ['italic'] },
        ])
      })

      it('passes down decorations from the parent element', () => {
        const editor = createEditor()

        const initialValue = [
          {
            children: [
              { text: 'before' },
              { text: 'middle' },
              { text: 'after' },
            ],
          },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0],
            decorations: () => [
              {
                anchor: { path: [0, 0], offset: 2 },
                focus: { path: [0, 2], offset: 2 },
                bold: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'be', decorations: [] },
          { text: 'fore', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: 'middle', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
          { text: 'af', decorations: ['bold'] },
          { text: 'ter', decorations: [] },
        ])
      })

      it('passes decorations down from the editor', () => {
        const editor = createEditor()

        const initialValue = [
          {
            children: [{ text: '0.0' }, { text: '0.1' }, { text: '0.2' }],
          },
          {
            children: [{ text: '1.0' }],
          },
          {
            children: [{ text: '2.0' }],
          },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [],
            decorations: () => [
              {
                anchor: { path: [0, 1], offset: 0 },
                focus: { path: [1, 0], offset: 3 },
                bold: true,
              },
            ],
          },
          {
            path: [0],
            decorations: () => [
              {
                ...Editor.range(editor, [0, 2]),
                italic: true,
              },
            ],
          },
          {
            path: [1, 0],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 0]),
                underline: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: '0.0', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: '0.1', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
          { text: '0.2', decorations: ['bold', 'italic'] },
        ])

        expect(getDecoratedLeaves(editor, [1, 0])).toEqual([
          { text: '1.0', decorations: ['bold', 'underline'] },
        ])

        expect(getDecoratedLeaves(editor, [2, 0])).toEqual([
          { text: '2.0', decorations: [] },
        ])
      })
    })

    describe('redecorating', () => {
      afterEach(() => jest.restoreAllMocks())

      it('skips splitting empty decorations when typing leaves the child count unchanged', async () => {
        const editor = createEditor()
        const initialValue = [{ children: [{ text: 'a' }] }, ...otherNodes()]
        const split = jest.spyOn(
          jest.requireActual<typeof import('slate-dom')>('slate-dom'),
          'splitDecorationsByChild'
        )

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable renderLeaf={renderLeaf} />
          </Slate>
        )
        split.mockClear()
        await act(async () => {
          Transforms.insertText(editor, 'b', {
            at: { path: [0, 0], offset: 1 },
          })
        })

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'ab', decorations: [] },
        ])
        expect(split.mock.calls.some(([, node]) => node === editor)).toBe(false)
      })

      it('updates empty child decorations as ranges and children change', async () => {
        const editor = createEditor()
        const initialValue = [{ children: [{ text: 'a' }] }, ...otherNodes()]
        const view = (bold: boolean) => (
          <Slate editor={editor} initialValue={initialValue}>
            <Editable
              decorate={decoratePaths(editor, [
                {
                  path: [],
                  decorations: () =>
                    bold ? [{ ...Editor.range(editor, [0]), bold: true }] : [],
                },
              ])}
              renderLeaf={renderLeaf}
            />
          </Slate>
        )
        const { rerender } = render(view(false))
        rerender(view(true))
        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'a', decorations: ['bold'] },
        ])
        rerender(view(false))
        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'a', decorations: [] },
        ])

        const index = initialValue.length
        await act(async () => {
          Transforms.insertNodes(
            editor,
            { children: [{ text: 'b' }] },
            { at: [index] }
          )
        })
        expect(getDecoratedLeaves(editor, [index, 0])).toEqual([
          { text: 'b', decorations: [] },
        ])
        await act(async () => {
          Transforms.removeNodes(editor, { at: [0] })
        })
        expect(getDecoratedLeaves(editor, [index - 1, 0])).toEqual([
          { text: 'b', decorations: [] },
        ])
      })

      it('redecorates when only the decoration paths change', () => {
        const editor = createEditor()
        const initialValue = [
          { children: [{ text: 'before' }, { text: 'middle' }] },
          ...otherNodes(),
        ]
        const decorate = (path: Path) =>
          decoratePaths(editor, [
            {
              path: [0, 1],
              decorations: () => [
                {
                  anchor: { path, offset: 0 },
                  focus: { path, offset: 6 },
                  bold: true,
                },
              ],
            },
          ])
        const view = (path: Path) => (
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate(path)} renderLeaf={renderLeaf} />
          </Slate>
        )
        const { rerender } = render(view([0, 1]))

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: 'middle', decorations: ['bold'] },
        ])
        rerender(view([0, 0]))
        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: 'middle', decorations: [] },
        ])
        rerender(view([0, 1]))
        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: 'middle', decorations: ['bold'] },
        ])
      })

      it('redecorates all nodes when the decorate function changes', () => {
        const editor = createEditor()

        const initialValue = [
          {
            children: [{ text: '0.0' }, { text: '0.1' }, { text: '0.2' }],
          },
          {
            children: [{ text: '1.0' }, { text: '1.1' }, { text: '1.2' }],
          },
          ...otherNodes(),
        ]

        const decorate1 = decoratePaths(editor, [
          {
            path: [],
            decorations: () => [
              {
                ...Editor.range(editor, [0, 0]),
                bold: true,
              },
              {
                ...Editor.range(editor, [0, 1]),
                italic: true,
              },
            ],
          },
          {
            path: [1, 0],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 0]),
                bold: true,
              },
            ],
          },
          {
            path: [1, 1],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 1]),
                italic: true,
              },
            ],
          },
        ])

        const decorate2 = decoratePaths(editor, [
          {
            path: [0],
            decorations: () => [
              {
                ...Editor.range(editor, [0, 1]),
                underline: true,
              },
              {
                ...Editor.range(editor, [0, 2]),
                bold: true,
              },
            ],
          },
          {
            path: [1, 1],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 1]),
                underline: true,
              },
            ],
          },
          {
            path: [1, 2],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 2]),
                bold: true,
              },
            ],
          },
        ])

        const { rerender } = render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate1} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: '0.0', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: '0.1', decorations: ['italic'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
          { text: '0.2', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [1, 0])).toEqual([
          { text: '1.0', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [1, 1])).toEqual([
          { text: '1.1', decorations: ['italic'] },
        ])

        expect(getDecoratedLeaves(editor, [1, 2])).toEqual([
          { text: '1.2', decorations: [] },
        ])

        rerender(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate2} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: '0.0', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [0, 1])).toEqual([
          { text: '0.1', decorations: ['underline'] },
        ])

        expect(getDecoratedLeaves(editor, [0, 2])).toEqual([
          { text: '0.2', decorations: ['bold'] },
        ])

        expect(getDecoratedLeaves(editor, [1, 0])).toEqual([
          { text: '1.0', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [1, 1])).toEqual([
          { text: '1.1', decorations: ['underline'] },
        ])

        expect(getDecoratedLeaves(editor, [1, 2])).toEqual([
          { text: '1.2', decorations: ['bold'] },
        ])
      })

      it('redecorates undecorated nodes when they change', async () => {
        const editor = createEditor()

        const initialValue = [
          { children: [{ text: 'The quick brown fox' }] },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0, 0],
            decorations: node =>
              Text.isText(node) && node.text.includes('box')
                ? [
                    {
                      ...Editor.range(editor, [0, 0]),
                      bold: true,
                    },
                  ]
                : [],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'The quick brown fox', decorations: [] },
        ])

        await act(async () => {
          Transforms.insertText(editor, 'b', {
            at: {
              anchor: { path: [0, 0], offset: 16 },
              focus: { path: [0, 0], offset: 17 },
            },
          })
        })

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'The quick brown box', decorations: ['bold'] },
        ])
      })

      it('redecorates decorated nodes when they change', async () => {
        const editor = createEditor()

        const initialValue = [
          { children: [{ text: 'The quick brown box' }] },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0, 0],
            decorations: node =>
              Text.isText(node) && node.text.includes('box')
                ? [
                    {
                      ...Editor.range(editor, [0, 0]),
                      bold: true,
                    },
                  ]
                : [],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'The quick brown box', decorations: ['bold'] },
        ])

        await act(async () => {
          Transforms.insertText(editor, 'f', {
            at: {
              anchor: { path: [0, 0], offset: 16 },
              focus: { path: [0, 0], offset: 17 },
            },
          })
        })

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'The quick brown fox', decorations: [] },
        ])
      })

      it('passes down new decorations from changed ancestors', async () => {
        const editor = createEditor()

        const initialValue = [
          {
            children: [
              { children: [{ text: 'Hello world!' }] },
              ...otherNodes(),
            ],
          },
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [0],
            decorations: node =>
              'bold' in node
                ? [
                    {
                      ...Editor.range(editor, [0, 0, 0]),
                      bold: true,
                    },
                  ]
                : [],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0, 0])).toEqual([
          { text: 'Hello world!', decorations: [] },
        ])

        await act(async () => {
          Transforms.setNodes(editor, { bold: true } as any, {
            at: [0],
          })
        })

        expect(getDecoratedLeaves(editor, [0, 0, 0])).toEqual([
          { text: 'Hello world!', decorations: ['bold'] },
        ])
      })

      it('does not redecorate unchanged nodes when their paths change', async () => {
        const editor = createEditor()

        const initialValue = [
          { children: [{ text: 'A' }] },
          { children: [{ text: 'B' }] },
          ...otherNodes(),
        ]

        const decorate = decoratePaths(editor, [
          {
            path: [1, 0],
            decorations: () => [
              {
                ...Editor.range(editor, [1, 0]),
                bold: true,
              },
            ],
          },
        ])

        render(
          <Slate editor={editor} initialValue={initialValue}>
            <Editable decorate={decorate} renderLeaf={renderLeaf} />
          </Slate>
        )

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: 'A', decorations: [] },
        ])

        expect(getDecoratedLeaves(editor, [1, 0])).toEqual([
          { text: 'B', decorations: ['bold'] },
        ])

        await act(async () => {
          Transforms.insertNodes(
            editor,
            { children: [{ text: '0' }] },
            {
              at: [0],
            }
          )
        })

        expect(getDecoratedLeaves(editor, [0, 0])).toEqual([
          { text: '0', decorations: [] },
        ])

        // A does not become bold even though it now matches the decoration
        expect(getDecoratedLeaves(editor, [1, 0])).toEqual([
          { text: 'A', decorations: [] },
        ])

        // B remains bold even though it no longer matches the decoration
        expect(getDecoratedLeaves(editor, [2, 0])).toEqual([
          { text: 'B', decorations: ['bold'] },
        ])
      })
    })
  }

  describe('without chunking', () => {
    withChunking(false)
  })

  describe('with chunking', () => {
    withChunking(true)
  })
})
