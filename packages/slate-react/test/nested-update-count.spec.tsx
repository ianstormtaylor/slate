import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { act } from '@testing-library/react'
import { createEditor, Descendant, Node, Transforms } from 'slate'
import { Editable, Slate, useSlateSelector, withReact } from '../src'

// Sets state from an effect on every change, as a save indicator or a
// character count does.
const LengthInEffect = () => {
  const text = useSlateSelector(editor => Node.string(editor))
  const [length, setLength] = useState(0)
  useEffect(() => {
    setLength(text.length)
  }, [text])
  return <span data-testid="length">{length}</span>
}

const flushMicrotasks = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe('changes that arrive faster than React can schedule a task', () => {
  const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT
  const eventDescriptor = Object.getOwnPropertyDescriptor(window, 'event')

  beforeEach(() => {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false
  })

  afterEach(() => {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment
    if (eventDescriptor) {
      Object.defineProperty(window, 'event', eventDescriptor)
    } else {
      delete (window as any).event
    }
    document.body.innerHTML = ''
  })

  it("does not reach React's nested update limit when an effect sets state", async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const editor = withReact(createEditor())
    const initialValue: Descendant[] = [{ children: [{ text: 'a' }] }]
    const root = createRoot(container)
    act(() => {
      root.render(
        <Slate editor={editor} initialValue={initialValue}>
          <Editable />
          <LengthInEffect />
        </Slate>
      )
    })

    // Slate calls onChange from a promise callback, where a throw would only
    // be an unhandled rejection.
    const errors: unknown[] = []
    const { onChange } = editor
    editor.onChange = options => {
      try {
        onChange(options)
      } catch (error) {
        errors.push(error)
      }
    }

    // In a browser, `window.event` is still the key event when the microtask
    // that calls onChange runs, so React renders the change synchronously.
    Object.defineProperty(window, 'event', {
      configurable: true,
      get: () => ({ type: 'keydown' }),
    })

    // More changes than React's limit of 50 nested updates, with only
    // microtasks between them: React's scheduler never gets a turn, as when
    // the browser has key events queued.
    const changeCount = 60
    for (let i = 0; i < changeCount; i++) {
      Transforms.insertText(editor, 'b', { at: { path: [0, 0], offset: 1 } })
      await flushMicrotasks()
    }

    expect(errors).toEqual([])
    expect(container.querySelector('[data-testid="length"]')?.textContent).toBe(
      String(changeCount + 1)
    )
    act(() => root.unmount())
  })
})
