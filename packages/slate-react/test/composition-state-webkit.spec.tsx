import React from 'react'
import { createEditor, Descendant } from 'slate'
import * as SlateDOM from 'slate-dom'
import { act, fireEvent, render } from '@testing-library/react'
import { Editable, ReactEditor, Slate, useComposing, withReact } from '../src'

// Safari on macOS. Tests for other environments replace these flags.
jest.mock('slate-dom', () => ({
  ...jest.requireActual('slate-dom'),
  IS_WEBKIT: true,
  IS_IOS: false,
}))

// jsdom does not implement `isContentEditable`.
Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

let shadowHost: HTMLElement | undefined

afterEach(() => {
  jest.restoreAllMocks()
  delete (window.navigator as { maxTouchPoints?: number }).maxTouchPoints
  delete (document as { execCommand?: unknown }).execCommand
  shadowHost?.remove()
  shadowHost = undefined
})

const initialValue: Descendant[] = [
  { type: 'paragraph', children: [{ text: 'hello world' }] } as Descendant,
]

const setup = (
  props: React.ComponentProps<typeof Editable> = {},
  container?: HTMLElement
) => {
  const editor = withReact(createEditor())
  const composing: boolean[] = []
  const ComposingProbe = () => {
    composing.push(useComposing())
    return null
  }
  const { getByRole, getByTestId } = render(
    <Slate editor={editor} initialValue={initialValue}>
      <Editable
        tabIndex={0}
        renderElement={({ attributes, children }) => (
          <p {...attributes}>
            <ComposingProbe />
            {children}
            <span
              contentEditable={false}
              data-testid="chip"
              onMouseDown={event => event.preventDefault()}
            />
          </p>
        )}
        {...props}
      />
    </Slate>,
    container && { container }
  )
  const textbox = getByRole('textbox')
  const chip = getByTestId('chip')
  const isComposing = () => ({
    rendered: composing[composing.length - 1],
    editor: ReactEditor.isComposing(editor),
  })
  return { textbox, chip, isComposing }
}

const startComposition = async (textbox: HTMLElement) => {
  await act(async () => {
    fireEvent.compositionStart(textbox, { data: '' })
    fireEvent.compositionUpdate(textbox, { data: 'k' })
  })
}

const mouseDown = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.mouseDown(element)
  })
}

const composingState = { rendered: true, editor: true }
const idleState = { rendered: false, editor: false }

describe('composition state in WebKit', () => {
  test('mousedown clears the composing state', async () => {
    const onMouseDown = jest.fn()
    const { textbox, isComposing } = setup({ onMouseDown })

    await startComposition(textbox)
    expect(isComposing()).toEqual(composingState)

    await mouseDown(textbox)

    expect(onMouseDown).toHaveBeenCalledTimes(1)
    expect(isComposing()).toEqual(idleState)
  })

  test.each<[string, (event: React.MouseEvent) => void | boolean]>([
    ['prevents the default', event => event.preventDefault()],
    [
      'prevents the default and returns false',
      event => {
        event.preventDefault()
        return false
      },
    ],
    ['stops propagation', event => event.stopPropagation()],
    ['returns true', () => true],
  ])(
    'mousedown keeps the composing state when the handler %s',
    async (_, handler) => {
      const onMouseDown = jest.fn(handler)
      const { textbox, isComposing } = setup({ onMouseDown })

      await startComposition(textbox)
      await mouseDown(textbox)

      expect(onMouseDown).toHaveBeenCalledTimes(1)
      expect(isComposing()).toEqual(composingState)
    }
  )

  test('mousedown keeps the composing state when an element in the editor prevents the default', async () => {
    const { textbox, chip, isComposing } = setup()

    await startComposition(textbox)
    await mouseDown(chip)

    expect(isComposing()).toEqual(composingState)
  })

  test('mousedown keeps the composing state on iOS', async () => {
    jest.replaceProperty(
      jest.requireMock<typeof SlateDOM>('slate-dom'),
      'IS_IOS',
      true
    )
    const { textbox, isComposing } = setup()

    await startComposition(textbox)
    await mouseDown(textbox)

    expect(isComposing()).toEqual(composingState)
  })

  test('mousedown keeps the composing state on iPadOS, which reports a Mac user agent', async () => {
    Object.defineProperty(window.navigator, 'maxTouchPoints', {
      configurable: true,
      value: 5,
    })
    const { textbox, isComposing } = setup()

    await startComposition(textbox)
    await mouseDown(textbox)

    expect(isComposing()).toEqual(composingState)
  })

  test('mousedown keeps the composing state outside WebKit', async () => {
    jest.replaceProperty(
      jest.requireMock<typeof SlateDOM>('slate-dom'),
      'IS_WEBKIT',
      false
    )
    const { textbox, isComposing } = setup()

    await startComposition(textbox)
    await mouseDown(textbox)

    expect(isComposing()).toEqual(composingState)
  })

  test('blur clears the composing state', async () => {
    const { textbox, isComposing } = setup()

    await act(async () => {
      textbox.focus()
    })
    await startComposition(textbox)
    expect(isComposing()).toEqual(composingState)

    await act(async () => {
      textbox.blur()
    })

    expect(isComposing()).toEqual(idleState)
  })
})

describe('shadow root selection workaround in WebKit', () => {
  const setupInShadowRoot = () => {
    shadowHost = document.createElement('div')
    document.body.appendChild(shadowHost)
    const container = document.createElement('div')
    shadowHost.attachShadow({ mode: 'open' }).appendChild(container)

    // jsdom does not implement `execCommand`.
    const execCommand = jest.fn()
    document.execCommand = execCommand

    return { ...setup({}, container), execCommand }
  }

  // The editor handles `selectionchange` at most once per 100 ms.
  const selectionChange = async () => {
    await act(async () => {
      fireEvent(document, new Event('selectionchange'))
      await new Promise(resolve => setTimeout(resolve, 150))
    })
  }

  test('selectionchange outside a composition reads the selection with execCommand', async () => {
    const { execCommand } = setupInShadowRoot()

    await selectionChange()

    expect(execCommand).toHaveBeenCalledWith('indent')
  })

  test('selectionchange during a composition leaves execCommand alone', async () => {
    const { textbox, execCommand } = setupInShadowRoot()

    await startComposition(textbox)
    await selectionChange()

    expect(execCommand).not.toHaveBeenCalled()
  })
})
