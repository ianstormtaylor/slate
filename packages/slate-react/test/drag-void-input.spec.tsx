import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Descendant, Editor, Transforms } from 'slate'
import { Editable, ReactEditor, Slate, withReact } from '../src'

const before = { children: [{ text: 'before' }] }
const video = { type: 'video', children: [{ text: '' }] } as Descendant
const after = { children: [{ text: 'after' }] }
const initialValue: Descendant[] = [before, video, after]

const makeDataTransfer = (type: 'text/plain' | 'Files') => {
  const data: Record<string, string> =
    type === 'text/plain' ? { 'text/plain': 'dragged' } : {}

  return {
    types: [type],
    getData: (format: string) => data[format] ?? '',
    setData: jest.fn((format: string, value: string) => {
      data[format] = value
    }),
  } as unknown as DataTransfer
}

const renderEditor = ({
  Field = 'input',
  fieldProps = {},
  handlers = {},
  value = initialValue,
}: {
  Field?: 'input' | 'textarea'
  fieldProps?: React.InputHTMLAttributes<HTMLInputElement>
  handlers?: React.ComponentProps<typeof Editable>
  value?: Descendant[]
} = {}) => {
  const editor = withReact(createEditor())
  editor.isVoid = element => 'type' in element
  const { container } = render(
    <Slate editor={editor} initialValue={value}>
      <Editable
        {...handlers}
        renderElement={({ attributes, children, element }) =>
          editor.isVoid(element) ? (
            <div {...attributes} data-testid="void" tabIndex={0}>
              <div contentEditable={false}>
                <Field {...(fieldProps as object)} />
              </div>
              {children}
            </div>
          ) : (
            <p {...attributes}>{children}</p>
          )
        }
      />
    </Slate>
  )
  const voidElements = container.querySelectorAll<HTMLElement>(
    '[data-testid="void"]'
  )

  return {
    editor,
    field: container.querySelector<HTMLElement>(Field)!,
    fields: container.querySelectorAll(Field),
    voidElement: voidElements[0],
  }
}

const dispatch = async (
  target: Element,
  type: 'dragstart' | 'dragover' | 'drop' | 'dragend',
  data: DataTransfer
) => {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: 1,
    clientY: 1,
  })
  Object.defineProperty(event, 'dataTransfer', { value: data })

  await act(async () => {
    target.dispatchEvent(event)
  })

  return event
}

const focus = (element: HTMLElement) => act(async () => element.focus())

describe('dragging on a field inside a void', () => {
  it.each(['input', 'textarea'] as const)(
    'leaves a drag starting in the %s to the browser',
    async Field => {
      const { editor, field } = renderEditor({ Field })
      await act(async () => {
        Transforms.select(editor, Editor.start(editor, [0]))
      })
      const selection = editor.selection
      const data = makeDataTransfer('text/plain')

      await focus(field)
      await dispatch(field, 'dragstart', data)

      expect(data.setData).not.toHaveBeenCalled()
      expect(editor.selection).toEqual(selection)
    }
  )

  it.each([
    ['input', 'a paragraph', 0],
    ['textarea', 'a paragraph', 0],
    ['input', 'the void', 1],
  ] as const)(
    'leaves text dragged over and dropped on the %s to the browser with the caret in %s',
    async (Field, _, block) => {
      const { editor, field } = renderEditor({ Field })
      await act(async () => {
        Transforms.select(editor, Editor.start(editor, [block]))
      })
      const data = makeDataTransfer('text/plain')

      const dragOver = await dispatch(field, 'dragover', data)
      const drop = await dispatch(field, 'drop', data)

      expect(dragOver.defaultPrevented).toBe(false)
      expect(drop.defaultPrevented).toBe(false)
      expect(editor.children).toEqual(initialValue)
    }
  )

  it.each([
    ['a checkbox', { type: 'checkbox' }],
    ['a read-only input', { readOnly: true }],
    ['a disabled input', { disabled: true }],
  ])('still handles text dropped on %s', async (_, fieldProps) => {
    const { editor, field } = renderEditor({ fieldProps })
    const insertData = jest.fn()
    editor.insertData = insertData
    const data = makeDataTransfer('text/plain')

    const dragOver = await dispatch(field, 'dragover', data)
    const drop = await dispatch(field, 'drop', data)

    expect(dragOver.defaultPrevented).toBe(true)
    expect(drop.defaultPrevented).toBe(true)
    expect(insertData).toHaveBeenCalledWith(data)
  })

  it.each([
    ['an empty', ''],
    ['a non-empty', 'title'],
  ])('still moves a void with %s text onto another input', async (_, text) => {
    const children = [{ text }]
    const first = { ...video, id: 'first', children } as Descendant
    const second = { ...video, id: 'second', children } as Descendant
    const { editor, fields, voidElement } = renderEditor({
      value: [before, first, second, after],
    })
    const data = makeDataTransfer('text/plain')

    await dispatch(voidElement, 'dragstart', data)
    const dragOver = await dispatch(fields[1], 'dragover', data)
    const drop = await dispatch(fields[1], 'drop', data)

    expect(dragOver.defaultPrevented).toBe(true)
    expect(drop.defaultPrevented).toBe(true)
    expect(editor.children).toEqual([before, second, first, after])
  })

  it.each([
    ['an expanded selection', (editor: Editor) => Editor.range(editor, [0])],
    ['a caret', (editor: Editor) => Editor.start(editor, [0])],
  ])('leaves document text dragged with %s to the browser', async (_, at) => {
    const { editor, field } = renderEditor()
    await act(async () => {
      Transforms.select(editor, at(editor))
    })
    const data = makeDataTransfer('text/plain')

    await dispatch(
      ReactEditor.toDOMNode(editor, editor).querySelector(
        '[data-slate-string]'
      )!,
      'dragstart',
      data
    )
    const dragOver = await dispatch(field, 'dragover', data)
    const drop = await dispatch(field, 'drop', data)

    expect(dragOver.defaultPrevented).toBe(false)
    expect(drop.defaultPrevented).toBe(false)
    expect(editor.children).toEqual(initialValue)
  })

  it('inserts text from the input where it is dropped', async () => {
    const { editor, field } = renderEditor()
    const editorElement = ReactEditor.toDOMNode(editor, editor)
    const range = document.createRange()
    range.setStart(
      editorElement.querySelectorAll('[data-slate-string]')[1].firstChild!,
      0
    )
    range.collapse(true)
    document.caretRangeFromPoint = jest.fn(() => range)
    const data = makeDataTransfer('text/plain')

    await focus(field)
    await dispatch(field, 'dragstart', data)
    await dispatch(editorElement.querySelectorAll('p')[1], 'drop', data)
    delete (document as { caretRangeFromPoint?: unknown }).caretRangeFromPoint

    expect(editor.children).toEqual([
      before,
      video,
      { children: [{ text: 'draggedafter' }] },
    ])
  })

  it('still handles files dragged over and dropped on the input', async () => {
    const { editor, field } = renderEditor()
    const insertData = jest.fn()
    editor.insertData = insertData
    const data = makeDataTransfer('Files')

    const dragOver = await dispatch(field, 'dragover', data)
    const drop = await dispatch(field, 'drop', data)

    expect(dragOver.defaultPrevented).toBe(true)
    expect(drop.defaultPrevented).toBe(true)
    expect(insertData).toHaveBeenCalledWith(data)
  })

  it('still drags the void itself', async () => {
    const { editor, voidElement } = renderEditor()
    const data = makeDataTransfer('text/plain')

    await focus(voidElement)
    await dispatch(voidElement, 'dragstart', data)

    expect(editor.selection).toEqual(Editor.range(editor, [1]))
    expect(data.setData).toHaveBeenCalledWith(
      'application/x-slate-fragment',
      expect.any(String)
    )
  })

  it.each(['text', 'checkbox'])(
    'still handles a selection dragged from a %s input without focus',
    async type => {
      const { editor, field } = renderEditor({ fieldProps: { type } })
      await act(async () => {
        Transforms.select(editor, Editor.range(editor, []))
      })
      const data = makeDataTransfer('text/plain')

      await dispatch(field, 'dragstart', data)

      expect(data.setData).toHaveBeenCalledWith(
        'application/x-slate-fragment',
        expect.any(String)
      )
    }
  )

  it('still calls the handlers of the Editable for the input', async () => {
    const handlers = {
      onDragStart: jest.fn(),
      onDragOver: jest.fn(),
      onDrop: jest.fn(),
      onDragEnd: jest.fn(),
    }
    const { field } = renderEditor({ handlers })
    const data = makeDataTransfer('text/plain')

    await focus(field)
    await dispatch(field, 'dragstart', data)
    await dispatch(field, 'dragover', data)
    await dispatch(field, 'drop', data)
    await dispatch(field, 'dragend', data)

    expect(handlers.onDragStart).toHaveBeenCalledTimes(1)
    expect(handlers.onDragOver).toHaveBeenCalledTimes(1)
    expect(handlers.onDrop).toHaveBeenCalledTimes(1)
    expect(handlers.onDragEnd).toHaveBeenCalledTimes(1)
  })
})
