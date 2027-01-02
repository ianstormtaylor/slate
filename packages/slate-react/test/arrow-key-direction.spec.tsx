import React from 'react'
import { createEditor, Descendant, Node, Range, Transforms } from 'slate'
import { act, fireEvent, render } from '@testing-library/react'
import {
  Editable,
  ReactEditor,
  RenderElementProps,
  Slate,
  withReact,
} from '../src'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

beforeAll(() => {
  const style = document.createElement('style')
  style.textContent = '[dir=rtl] { direction: rtl }'
  document.head.appendChild(style)
})

const paragraph = (text: string) =>
  ({ children: [{ text }] }) as unknown as Descendant

const list = (...items: string[]) =>
  ({ children: items.map(paragraph) }) as unknown as Descendant

const link = (text: string) => ({ type: 'link', children: [{ text }] })

const ArrowLeft = { key: 'ArrowLeft', which: 37 }
const ArrowRight = { key: 'ArrowRight', which: 39 }

const setup = async (
  initialValue: Descendant[],
  at: Range,
  renderElement?: (props: RenderElementProps) => React.JSX.Element
) => {
  const editor = withReact(createEditor())
  editor.isInline = element => 'type' in element && element.type === 'link'

  act(() => {
    render(
      <Slate editor={editor} initialValue={initialValue}>
        <Editable renderElement={renderElement} />
      </Slate>
    )
  })

  await act(async () => {
    Transforms.select(editor, at)
  })

  const press = async (key: typeof ArrowLeft) => {
    await act(async () => {
      fireEvent.keyDown(ReactEditor.toDOMNode(editor, editor), key)
    })
  }

  return { editor, press }
}

const caret = (path: number[], offset: number): Range => ({
  anchor: { path, offset },
  focus: { path, offset },
})

describe('arrow key direction', () => {
  describe('a left-to-right item after a right-to-left one', () => {
    const value = [list('שלום', 'hello')]

    test('ArrowLeft goes back', async () => {
      const { editor, press } = await setup(value, caret([0, 1, 0], 2))

      await press(ArrowLeft)

      expect(editor.selection).toEqual(caret([0, 1, 0], 1))
    })

    test('ArrowRight goes forward', async () => {
      const { editor, press } = await setup(value, caret([0, 1, 0], 2))

      await press(ArrowRight)

      expect(editor.selection).toEqual(caret([0, 1, 0], 3))
    })

    test('ArrowLeft collapses an expanded selection to its start', async () => {
      const { editor, press } = await setup(value, {
        anchor: { path: [0, 1, 0], offset: 1 },
        focus: { path: [0, 1, 0], offset: 4 },
      })

      await press(ArrowLeft)

      expect(editor.selection).toEqual(caret([0, 1, 0], 1))
    })
  })

  describe('a right-to-left item after a left-to-right one', () => {
    const value = [list('hello', 'שלום')]

    test('ArrowLeft goes forward', async () => {
      const { editor, press } = await setup(value, caret([0, 1, 0], 2))

      await press(ArrowLeft)

      expect(editor.selection).toEqual(caret([0, 1, 0], 3))
    })

    test('ArrowRight goes back', async () => {
      const { editor, press } = await setup(value, caret([0, 1, 0], 2))

      await press(ArrowRight)

      expect(editor.selection).toEqual(caret([0, 1, 0], 1))
    })
  })

  test('an empty block after right-to-left text is right-to-left', async () => {
    const { editor, press } = await setup(
      [paragraph('שלום'), paragraph(''), paragraph('שלום')],
      caret([1, 0], 0)
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([2, 0], 0))
  })

  test('ArrowLeft goes back in a digits item of a right-to-left list', async () => {
    const { editor, press } = await setup(
      [list('שלום', '123')],
      caret([0, 1, 0], 2)
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 1, 0], 1))
  })

  test('an empty item in a right-to-left list is right-to-left', async () => {
    const { editor, press } = await setup(
      [list('שלום', '', 'שלום')],
      caret([0, 1, 0], 0)
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 2, 0], 0))
  })

  test('an empty block can get its direction from the app', async () => {
    const { editor, press } = await setup(
      [paragraph('one'), paragraph(''), paragraph('two')],
      caret([1, 0], 0),
      ({ attributes, children, element }) => (
        <div
          {...attributes}
          style={Node.string(element) === '' ? { direction: 'rtl' } : undefined}
        >
          {children}
        </div>
      )
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([2, 0], 0))
  })

  test('a right-to-left link follows its left-to-right paragraph', async () => {
    const { editor, press } = await setup(
      [
        {
          children: [{ text: 'hello ' }, link('שלום'), { text: '' }],
        } as unknown as Descendant,
      ],
      caret([0, 1, 0], 2)
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 1, 0], 1))
  })

  test('a selection across items follows the item of its focus', async () => {
    const { editor, press } = await setup([list('שלום', 'hello')], {
      anchor: { path: [0, 0, 0], offset: 1 },
      focus: { path: [0, 1, 0], offset: 2 },
    })

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 0, 0], 1))
  })

  test('left-to-right text keeps its direction in a right-to-left page', async () => {
    const { editor, press } = await setup(
      [paragraph('hello')],
      caret([0, 0], 2),
      ({ attributes, children }) => (
        <div {...attributes} style={{ direction: 'rtl' }}>
          {children}
        </div>
      )
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 0], 1))
  })

  test('ArrowLeft goes forward in a right-to-left paragraph', async () => {
    const { editor, press } = await setup([paragraph('שלום')], caret([0, 0], 2))

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 0], 3))
  })

  test('ArrowLeft goes back in a left-to-right paragraph', async () => {
    const { editor, press } = await setup(
      [paragraph('hello')],
      caret([0, 0], 2)
    )

    await press(ArrowLeft)

    expect(editor.selection).toEqual(caret([0, 0], 1))
  })
})
