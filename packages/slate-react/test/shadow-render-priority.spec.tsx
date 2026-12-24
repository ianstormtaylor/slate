import React from 'react'
import { createRoot } from 'react-dom/client'
import { act } from '@testing-library/react'
import { createEditor, Descendant, Transforms } from 'slate'
import { Editable, Slate, withReact } from '../src'

const mount = (container: HTMLElement) => {
  const editor = withReact(createEditor())
  const initialValue: Descendant[] = [{ children: [{ text: 'a' }] }]
  const root = createRoot(container)
  act(() => {
    root.render(
      <Slate editor={editor} initialValue={initialValue}>
        <Editable />
      </Slate>
    )
  })
  return { editor, root }
}

const flushMicrotasks = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}

describe('rendering changes inside a shadow root', () => {
  const actEnvironment = (globalThis as any).IS_REACT_ACT_ENVIRONMENT

  beforeEach(() => {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = false
  })

  afterEach(() => {
    ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = actEnvironment
    document.body.innerHTML = ''
  })

  it('renders a change before the next task', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const shadowRoot = host.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    shadowRoot.appendChild(container)
    const { editor, root } = mount(container)

    Transforms.insertText(editor, 'b', { at: { path: [0, 0], offset: 1 } })
    await flushMicrotasks()

    expect(container.textContent).toBe('ab')
    act(() => root.unmount())
  })

  it('keeps default priority outside a shadow root', async () => {
    const container = document.createElement('div')
    document.body.appendChild(container)
    const { editor, root } = mount(container)

    Transforms.insertText(editor, 'b', { at: { path: [0, 0], offset: 1 } })
    await flushMicrotasks()

    expect(container.textContent).toBe('a')
    act(() => root.unmount())
  })
})
