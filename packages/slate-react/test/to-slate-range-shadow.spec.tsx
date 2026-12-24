import React from 'react'
import { createEditor, Descendant, Transforms } from 'slate'
import { IS_FOCUSED } from 'slate-dom'
import { act, render } from '@testing-library/react'
import { Editable, ReactEditor, Slate, withReact } from '../src'

Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
  configurable: true,
  get() {
    return (
      this.closest('[contenteditable]')?.getAttribute('contenteditable') ===
      'true'
    )
  },
})

const initialValue: Descendant[] = [
  { type: 'paragraph', children: [{ text: 'hello shadow' }] } as Descendant,
]

const hosts: HTMLElement[] = []

const renderInNestedShadow = () => {
  const host = document.createElement('div')
  document.body.appendChild(host)
  const outerShadow = host.attachShadow({ mode: 'open' })
  const innerHost = document.createElement('div')
  outerShadow.appendChild(innerHost)
  const innerShadow = innerHost.attachShadow({ mode: 'open' })
  const container = document.createElement('div')
  innerShadow.appendChild(container)
  hosts.push(host)

  const editor = withReact(createEditor())

  act(() => {
    render(
      <Slate editor={editor} initialValue={initialValue}>
        <Editable />
      </Slate>,
      { container }
    )
  })

  const textNode = container.querySelector('[data-slate-string]')!.firstChild!
  return { host, editor, textNode, innerShadow, outerShadow }
}

const createStaticRange = (
  startContainer: Node,
  startOffset: number,
  endContainer: Node = startContainer,
  endOffset: number = startOffset
) => new StaticRange({ startContainer, startOffset, endContainer, endOffset })

const createSelectionFrom = (
  anchorNode: Node,
  anchorOffset: number,
  focusNode: Node,
  focusOffset: number
) => {
  const selection = Object.create(Selection.prototype) as Selection
  Object.defineProperties(selection, {
    anchorNode: { value: anchorNode, configurable: true },
    anchorOffset: { value: anchorOffset, configurable: true },
    focusNode: { value: focusNode, configurable: true },
    focusOffset: { value: focusOffset, configurable: true },
    isCollapsed: {
      value: anchorNode === focusNode && anchorOffset === focusOffset,
      configurable: true,
    },
    type: {
      value:
        anchorNode === focusNode && anchorOffset === focusOffset
          ? 'Caret'
          : 'Range',
      configurable: true,
    },
    rangeCount: { value: 1, configurable: true },
  })
  return selection
}

const selectionPrototype = Selection.prototype
const originalGetComposedRanges = Object.getOwnPropertyDescriptor(
  selectionPrototype,
  'getComposedRanges'
)
const originalDirection = Object.getOwnPropertyDescriptor(
  selectionPrototype,
  'direction'
)

const mockComposedRanges = (
  ranges: StaticRange[],
  direction: 'forward' | 'backward' | 'none' = 'forward'
) => {
  const getComposedRanges = jest.fn(
    (_options?: GetComposedRangesOptions) => ranges
  )
  Object.defineProperty(selectionPrototype, 'getComposedRanges', {
    value: getComposedRanges,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(selectionPrototype, 'direction', {
    get: () => direction,
    configurable: true,
  })
  return getComposedRanges
}

afterEach(() => {
  if (originalGetComposedRanges) {
    Object.defineProperty(
      selectionPrototype,
      'getComposedRanges',
      originalGetComposedRanges
    )
  } else {
    delete (selectionPrototype as unknown as Record<string, unknown>)
      .getComposedRanges
  }
  if (originalDirection) {
    Object.defineProperty(selectionPrototype, 'direction', originalDirection)
  } else {
    delete (selectionPrototype as unknown as Record<string, unknown>).direction
  }
  hosts.splice(0).forEach(host => host.remove())
  document.getSelection()?.removeAllRanges()
})

describe('ReactEditor.toSlateRange in Shadow DOM', () => {
  test('maps forward composed ranges and passes the full shadowRoots chain', () => {
    const { host, editor, textNode, innerShadow, outerShadow } =
      renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)
    const getComposedRanges = mockComposedRanges([
      createStaticRange(textNode, 2, textNode, 7),
    ])

    const range = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
    expect(getComposedRanges).toHaveBeenCalledTimes(1)
    expect(getComposedRanges).toHaveBeenCalledWith({
      shadowRoots: [innerShadow, outerShadow],
    })
  })

  test('maps backward composed ranges by direction', () => {
    const { host, editor, textNode } = renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)
    mockComposedRanges(
      [createStaticRange(textNode, 2, textNode, 7)],
      'backward'
    )

    const range = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 7 },
      focus: { path: [0, 0], offset: 2 },
    })
  })

  test('falls back to the selection endpoints when getComposedRanges returns no ranges', () => {
    const { editor, textNode, innerShadow, outerShadow } =
      renderInNestedShadow()
    const getComposedRanges = mockComposedRanges([])
    const selection = createSelectionFrom(textNode, 2, textNode, 7)

    const range = ReactEditor.toSlateRange(editor, selection, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
    expect(getComposedRanges).toHaveBeenCalledWith({
      shadowRoots: [innerShadow, outerShadow],
    })
  })

  test('falls back to the selection endpoints when getComposedRanges is unavailable', () => {
    const { editor, textNode } = renderInNestedShadow()
    const selection = createSelectionFrom(textNode, 2, textNode, 7)

    const range = ReactEditor.toSlateRange(editor, selection, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
  })

  test('falls back to variadic getComposedRanges arguments when dictionary syntax throws TypeError', () => {
    const { host, editor, textNode, innerShadow, outerShadow } =
      renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)
    const getComposedRanges = jest.fn((...args: unknown[]) => {
      if (args.length > 0 && !(args[0] instanceof ShadowRoot)) {
        throw new TypeError('Expected ShadowRoot argument')
      }
      return [createStaticRange(textNode, 2, textNode, 7)]
    })
    Object.defineProperty(selectionPrototype, 'getComposedRanges', {
      value: getComposedRanges,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(selectionPrototype, 'direction', {
      get: () => 'forward',
      configurable: true,
    })

    const first = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })
    const second = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(first).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
    expect(second).toEqual(first)
    expect(getComposedRanges).toHaveBeenCalledTimes(3)
    expect(getComposedRanges).toHaveBeenNthCalledWith(1, {
      shadowRoots: [innerShadow, outerShadow],
    })
    expect(getComposedRanges).toHaveBeenNthCalledWith(
      2,
      innerShadow,
      outerShadow
    )
    expect(getComposedRanges).toHaveBeenNthCalledWith(
      3,
      innerShadow,
      outerShadow
    )
  })

  test('falls back to variadic getComposedRanges arguments for cross-realm TypeError', () => {
    const { host, editor, textNode, innerShadow, outerShadow } =
      renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)
    const getComposedRanges = jest.fn((...args: unknown[]) => {
      if (args.length > 0 && !(args[0] instanceof ShadowRoot)) {
        throw Object.assign(new Error('cross-realm'), { name: 'TypeError' })
      }
      return [createStaticRange(textNode, 2, textNode, 7)]
    })
    Object.defineProperty(selectionPrototype, 'getComposedRanges', {
      value: getComposedRanges,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(selectionPrototype, 'direction', {
      get: () => 'forward',
      configurable: true,
    })

    const first = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })
    const second = ReactEditor.toSlateRange(editor, document.getSelection()!, {
      exactMatch: false,
      suppressThrow: false,
    })

    expect(first).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
    expect(second).toEqual(first)
    expect(getComposedRanges).toHaveBeenCalledTimes(3)
    expect(getComposedRanges).toHaveBeenNthCalledWith(1, {
      shadowRoots: [innerShadow, outerShadow],
    })
    expect(getComposedRanges).toHaveBeenNthCalledWith(
      2,
      innerShadow,
      outerShadow
    )
    expect(getComposedRanges).toHaveBeenNthCalledWith(
      3,
      innerShadow,
      outerShadow
    )
  })

  test('rethrows non-TypeError errors from getComposedRanges without caching variadic mode', () => {
    const { host, editor, textNode, innerShadow, outerShadow } =
      renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)
    let shouldThrow = true
    const getComposedRanges = jest.fn((_options?: GetComposedRangesOptions) => {
      if (shouldThrow) {
        shouldThrow = false
        throw new Error('boom')
      }
      return [createStaticRange(textNode, 2, textNode, 7)]
    })
    Object.defineProperty(selectionPrototype, 'getComposedRanges', {
      value: getComposedRanges,
      configurable: true,
      writable: true,
    })
    Object.defineProperty(selectionPrototype, 'direction', {
      get: () => 'forward',
      configurable: true,
    })

    expect(() =>
      ReactEditor.toSlateRange(editor, document.getSelection()!, {
        exactMatch: false,
        suppressThrow: false,
      })
    ).toThrow('boom')

    expect(
      ReactEditor.toSlateRange(editor, document.getSelection()!, {
        exactMatch: false,
        suppressThrow: false,
      })
    ).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 7 },
    })
    expect(getComposedRanges).toHaveBeenCalledTimes(2)
    expect(getComposedRanges).toHaveBeenNthCalledWith(1, {
      shadowRoots: [innerShadow, outerShadow],
    })
    expect(getComposedRanges).toHaveBeenNthCalledWith(2, {
      shadowRoots: [innerShadow, outerShadow],
    })
  })

  test('maps a collapsed composed selection', () => {
    const { host, editor, textNode } = renderInNestedShadow()
    document.getSelection()!.collapse(host, 0)

    mockComposedRanges([createStaticRange(textNode, 4, textNode, 4)], 'none')
    expect(
      ReactEditor.toSlateRange(editor, document.getSelection()!, {
        exactMatch: false,
        suppressThrow: false,
      })
    ).toEqual({
      anchor: { path: [0, 0], offset: 4 },
      focus: { path: [0, 0], offset: 4 },
    })
  })

  test('skips composed range lookup when the editor is not mounted', () => {
    const editor = withReact(createEditor())
    const textNode = document.createTextNode('detached')
    const selection = createSelectionFrom(textNode, 0, textNode, 0)
    const getComposedRanges = mockComposedRanges([
      createStaticRange(textNode, 0, textNode, 0),
    ])

    expect(
      ReactEditor.toSlateRange(editor, selection, {
        exactMatch: false,
        suppressThrow: true,
      })
    ).toBeNull()
    expect(getComposedRanges).not.toHaveBeenCalled()
  })

  test('skips composed ranges for Firefox multi-range table selections inside nested Shadow DOM', () => {
    const originalUserAgent = Object.getOwnPropertyDescriptor(
      window.navigator,
      'userAgent'
    )
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (X11; Linux x86_64; rv:138.0) Gecko/20100101 Firefox/138.0',
    })

    try {
      jest.isolateModules(() => {
        const IsolatedReact = require('react') as typeof import('react')
        const {
          act: isolatedAct,
          cleanup: isolatedCleanup,
          render: isolatedRender,
        } = require('@testing-library/react/pure') as typeof import('@testing-library/react')
        const { createEditor: createIsolatedEditor } =
          require('slate') as typeof import('slate')
        const {
          Editable: IsolatedEditable,
          ReactEditor: IsolatedReactEditor,
          Slate: IsolatedSlate,
          withReact: isolatedWithReact,
        } = require('../src') as typeof import('../src')

        const host = document.createElement('div')
        document.body.appendChild(host)
        const outerShadow = host.attachShadow({ mode: 'open' })
        const innerHost = document.createElement('div')
        outerShadow.appendChild(innerHost)
        const innerShadow = innerHost.attachShadow({ mode: 'open' })
        const container = document.createElement('div')
        innerShadow.appendChild(container)
        hosts.push(host)

        const editor = isolatedWithReact(createIsolatedEditor())
        const value: Descendant[] = [
          {
            type: 'table',
            children: [
              {
                type: 'table-row',
                children: [
                  { type: 'table-cell', children: [{ text: 'cell A' }] },
                  { type: 'table-cell', children: [{ text: 'cell B' }] },
                ],
              },
              {
                type: 'table-row',
                children: [
                  { type: 'table-cell', children: [{ text: 'cell C' }] },
                  { type: 'table-cell', children: [{ text: 'cell D' }] },
                ],
              },
            ],
          } as unknown as Descendant,
        ]

        const renderElement = ({
          attributes,
          children,
          element,
        }: {
          attributes: Record<string, unknown>
          children: React.ReactNode
          element: { type?: string }
        }) => {
          switch (element.type) {
            case 'table':
              return IsolatedReact.createElement(
                'table',
                null,
                IsolatedReact.createElement('tbody', attributes, children)
              )
            case 'table-row':
              return IsolatedReact.createElement('tr', attributes, children)
            case 'table-cell':
              return IsolatedReact.createElement('td', attributes, children)
            default:
              return IsolatedReact.createElement('p', attributes, children)
          }
        }

        isolatedAct(() => {
          isolatedRender(
            IsolatedReact.createElement(IsolatedSlate, {
              editor,
              initialValue: value,
              children: IsolatedReact.createElement(IsolatedEditable, {
                renderElement: renderElement as never,
              }),
            }),
            { container }
          )
        })

        const rows = container.querySelectorAll('tr')
        const firstRange = document.createRange()
        firstRange.setStart(rows[0], 0)
        firstRange.setEnd(rows[0], 1)
        const lastRange = document.createRange()
        lastRange.setStart(rows[1], 1)
        lastRange.setEnd(rows[1], 2)
        const getComposedRanges = mockComposedRanges([
          createStaticRange(rows[0], 0, rows[0], 1),
        ])
        const selection = Object.create(Selection.prototype) as Selection
        Object.defineProperties(selection, {
          anchorNode: { value: rows[1], configurable: true },
          anchorOffset: { value: 2, configurable: true },
          focusNode: { value: rows[0], configurable: true },
          focusOffset: { value: 0, configurable: true },
          isCollapsed: { value: false, configurable: true },
          rangeCount: { value: 2, configurable: true },
          getRangeAt: {
            value: (index: number) => (index === 0 ? firstRange : lastRange),
            configurable: true,
          },
        })

        expect(
          IsolatedReactEditor.toSlateRange(editor, selection, {
            exactMatch: false,
            suppressThrow: false,
          })
        ).toEqual({
          anchor: { path: [0, 1, 1, 0], offset: 'cell D'.length },
          focus: { path: [0, 0, 0, 0], offset: 0 },
        })
        expect(getComposedRanges).not.toHaveBeenCalled()
        isolatedCleanup()
      })
    } finally {
      if (originalUserAgent) {
        Object.defineProperty(window.navigator, 'userAgent', originalUserAgent)
      } else {
        delete (window.navigator as unknown as Record<string, unknown>)
          .userAgent
      }
    }
  })
})

describe('ReactEditor.toSlatePoint with a ShadowRoot parent', () => {
  test('does not throw when parentNode is a ShadowRoot', () => {
    const { editor, innerShadow } = renderInNestedShadow()
    const strayText = document.createTextNode('stray')
    innerShadow.appendChild(strayText)

    expect(
      ReactEditor.toSlatePoint(editor, [strayText, 0], {
        exactMatch: true,
        suppressThrow: true,
      })
    ).toBeNull()
    expect(() =>
      ReactEditor.toSlatePoint(editor, [strayText, 0], {
        exactMatch: true,
        suppressThrow: false,
      })
    ).toThrow('Cannot resolve a Slate point from DOM point')
  })

  test('does not throw on Android when parentNode is a ShadowRoot and exactMatch is false', () => {
    const originalUserAgent = Object.getOwnPropertyDescriptor(
      window.navigator,
      'userAgent'
    )
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    })

    try {
      jest.isolateModules(() => {
        const IsolatedReact = require('react') as typeof import('react')
        const {
          act: isolatedAct,
          cleanup: isolatedCleanup,
          render: isolatedRender,
        } = require('@testing-library/react/pure') as typeof import('@testing-library/react')
        const { createEditor: createIsolatedEditor } =
          require('slate') as typeof import('slate')
        const {
          Editable: IsolatedEditable,
          ReactEditor: IsolatedReactEditor,
          Slate: IsolatedSlate,
          withReact: isolatedWithReact,
        } = require('../src') as typeof import('../src')

        const host = document.createElement('div')
        document.body.appendChild(host)
        const shadowRoot = host.attachShadow({ mode: 'open' })
        const container = document.createElement('div')
        shadowRoot.appendChild(container)
        hosts.push(host)

        const editor = isolatedWithReact(createIsolatedEditor())
        isolatedAct(() => {
          isolatedRender(
            IsolatedReact.createElement(IsolatedSlate, {
              editor,
              initialValue,
              children: IsolatedReact.createElement(IsolatedEditable),
            }),
            { container }
          )
        })

        const strayText = document.createTextNode('stray')
        shadowRoot.appendChild(strayText)

        expect(
          IsolatedReactEditor.toSlatePoint(editor, [strayText, 0], {
            exactMatch: false,
            suppressThrow: true,
          })
        ).toBeNull()
        expect(() =>
          IsolatedReactEditor.toSlatePoint(editor, [strayText, 0], {
            exactMatch: false,
            suppressThrow: false,
          })
        ).toThrow('Cannot resolve a Slate point from DOM point')
        isolatedCleanup()
      })
    } finally {
      if (originalUserAgent) {
        Object.defineProperty(window.navigator, 'userAgent', originalUserAgent)
      } else {
        delete (window.navigator as unknown as Record<string, unknown>)
          .userAgent
      }
    }
  })
})

describe('Editable selectionchange in nested Shadow DOM', () => {
  test('syncs a backward composed range on WebKit selectionchange without execCommand indent', async () => {
    const originalUserAgent = Object.getOwnPropertyDescriptor(
      window.navigator,
      'userAgent'
    )
    const originalExecCommand = Object.getOwnPropertyDescriptor(
      document,
      'execCommand'
    )
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
    })
    const execCommand = jest.fn(() => true)
    Object.defineProperty(document, 'execCommand', {
      configurable: true,
      writable: true,
      value: execCommand,
    })

    try {
      await jest.isolateModulesAsync(async () => {
        const IsolatedReact = require('react') as typeof import('react')
        const {
          act: isolatedAct,
          cleanup: isolatedCleanup,
          render: isolatedRender,
        } = require('@testing-library/react/pure') as typeof import('@testing-library/react')
        const { createEditor: createIsolatedEditor } =
          require('slate') as typeof import('slate')
        const {
          Editable: IsolatedEditable,
          ReactEditor: IsolatedReactEditor,
          Slate: IsolatedSlate,
          withReact: isolatedWithReact,
        } = require('../src') as typeof import('../src')

        const host = document.createElement('div')
        document.body.appendChild(host)
        const outerShadow = host.attachShadow({ mode: 'open' })
        const innerHost = document.createElement('div')
        outerShadow.appendChild(innerHost)
        const innerShadow = innerHost.attachShadow({ mode: 'open' })
        const container = document.createElement('div')
        innerShadow.appendChild(container)
        hosts.push(host)

        const editor = isolatedWithReact(createIsolatedEditor())
        isolatedAct(() => {
          isolatedRender(
            IsolatedReact.createElement(IsolatedSlate, {
              editor,
              initialValue,
              children: IsolatedReact.createElement(IsolatedEditable),
            }),
            { container }
          )
        })

        const editableEl = IsolatedReactEditor.toDOMNode(editor, editor)
        Object.defineProperty(innerShadow, 'activeElement', {
          configurable: true,
          get: () => editableEl,
        })

        const textNode = container.querySelector('[data-slate-string]')!
          .firstChild!
        document.getSelection()!.collapse(host, 0)
        const getComposedRanges = mockComposedRanges(
          [createStaticRange(textNode, 2, textNode, 7)],
          'backward'
        )

        await isolatedAct(async () => {
          document.dispatchEvent(new Event('selectionchange'))
          await new Promise(resolve => setTimeout(resolve, 0))
        })

        expect(execCommand).not.toHaveBeenCalled()
        expect(getComposedRanges).toHaveBeenCalledWith({
          shadowRoots: [innerShadow, outerShadow],
        })
        expect(editor.selection).toEqual({
          anchor: { path: [0, 0], offset: 7 },
          focus: { path: [0, 0], offset: 2 },
        })
        isolatedCleanup()
      })
    } finally {
      if (originalUserAgent) {
        Object.defineProperty(window.navigator, 'userAgent', originalUserAgent)
      } else {
        delete (window.navigator as unknown as Record<string, unknown>)
          .userAgent
      }
      if (originalExecCommand) {
        Object.defineProperty(document, 'execCommand', originalExecCommand)
      } else {
        delete (document as unknown as Record<string, unknown>).execCommand
      }
    }
  })

  test('uses endContainer as anchorNode for backward composed ranges during selectionchange', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const outerShadow = host.attachShadow({ mode: 'open' })
    const innerHost = document.createElement('div')
    outerShadow.appendChild(innerHost)
    const innerShadow = innerHost.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    innerShadow.appendChild(container)
    hosts.push(host)

    const editor = withReact(createEditor())
    const value: Descendant[] = [
      { type: 'locked', children: [{ text: 'locked' }] } as Descendant,
      { type: 'paragraph', children: [{ text: 'editable' }] } as Descendant,
    ]

    act(() => {
      render(
        <Slate editor={editor} initialValue={value}>
          <Editable
            renderElement={({ attributes, children, element }) =>
              (element as { type?: string }).type === 'locked' ? (
                <p {...attributes} contentEditable={false}>
                  {children}
                </p>
              ) : (
                <p {...attributes}>{children}</p>
              )
            }
          />
        </Slate>,
        { container }
      )
    })

    const editableEl = ReactEditor.toDOMNode(editor, editor)
    Object.defineProperty(innerShadow, 'activeElement', {
      configurable: true,
      get: () => editableEl,
    })

    const strings = container.querySelectorAll('[data-slate-string]')
    const lockedText = strings[0].firstChild!
    const editableText = strings[1].firstChild!
    document.getSelection()!.collapse(host, 0)
    mockComposedRanges(
      [createStaticRange(lockedText, 1, editableText, 4)],
      'backward'
    )

    await act(async () => {
      document.dispatchEvent(new Event('selectionchange'))
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(editor.selection).toEqual({
      anchor: { path: [1, 0], offset: 4 },
      focus: { path: [0, 0], offset: 1 },
    })
  })

  test('uses startContainer as anchorNode for forward composed ranges during selectionchange', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const outerShadow = host.attachShadow({ mode: 'open' })
    const innerHost = document.createElement('div')
    outerShadow.appendChild(innerHost)
    const innerShadow = innerHost.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    innerShadow.appendChild(container)
    hosts.push(host)

    const editor = withReact(createEditor())
    const value: Descendant[] = [
      { type: 'paragraph', children: [{ text: 'editable' }] } as Descendant,
      { type: 'locked', children: [{ text: 'locked' }] } as Descendant,
    ]

    act(() => {
      render(
        <Slate editor={editor} initialValue={value}>
          <Editable
            renderElement={({ attributes, children, element }) =>
              (element as { type?: string }).type === 'locked' ? (
                <p {...attributes} contentEditable={false}>
                  {children}
                </p>
              ) : (
                <p {...attributes}>{children}</p>
              )
            }
          />
        </Slate>,
        { container }
      )
    })

    const editableEl = ReactEditor.toDOMNode(editor, editor)
    Object.defineProperty(innerShadow, 'activeElement', {
      configurable: true,
      get: () => editableEl,
    })

    const strings = container.querySelectorAll('[data-slate-string]')
    const editableText = strings[0].firstChild!
    const lockedText = strings[1].firstChild!
    document.getSelection()!.collapse(host, 0)
    mockComposedRanges(
      [createStaticRange(editableText, 2, lockedText, 3)],
      'forward'
    )

    await act(async () => {
      document.dispatchEvent(new Event('selectionchange'))
      await new Promise(resolve => setTimeout(resolve, 0))
    })

    expect(editor.selection).toEqual({
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [1, 0], offset: 3 },
    })
  })

  test('falls back to domSelection nodes on selectionchange when getComposedRanges returns empty', async () => {
    const { editor, textNode, innerShadow } = renderInNestedShadow()
    const editableEl = ReactEditor.toDOMNode(editor, editor)
    Object.defineProperty(innerShadow, 'activeElement', {
      configurable: true,
      get: () => editableEl,
    })

    mockComposedRanges([])
    const selection = createSelectionFrom(textNode, 1, textNode, 5)
    const getSelectionSpy = jest
      .spyOn(document, 'getSelection')
      .mockReturnValue(selection)

    try {
      await act(async () => {
        document.dispatchEvent(new Event('selectionchange'))
        await new Promise(resolve => setTimeout(resolve, 0))
      })

      expect(editor.selection).toEqual({
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 5 },
      })
    } finally {
      getSelectionSpy.mockRestore()
    }
  })

  test('reads composed selection nodes when the document selection reports the outer host', async () => {
    jest.useFakeTimers()
    try {
      const host = document.createElement('div')
      document.body.appendChild(host)
      const outerShadow = host.attachShadow({ mode: 'open' })
      const innerHost = document.createElement('div')
      outerShadow.appendChild(innerHost)
      const innerShadow = innerHost.attachShadow({ mode: 'open' })
      const container = document.createElement('div')
      innerShadow.appendChild(container)
      hosts.push(host)

      const editor = withReact(createEditor())
      const element = (revision: number) => (
        <Slate editor={editor} initialValue={initialValue}>
          <Editable data-revision={revision} />
        </Slate>
      )
      const view = render(element(0), { container })
      const editableEl = ReactEditor.toDOMNode(editor, editor)
      const textNode = container.querySelector('[data-slate-string]')!
        .firstChild!
      Object.defineProperty(innerShadow, 'activeElement', {
        configurable: true,
        get: () => editableEl,
      })

      await act(async () => {
        IS_FOCUSED.set(editor, true)
        Transforms.select(editor, {
          anchor: { path: [0, 0], offset: 0 },
          focus: { path: [0, 0], offset: 0 },
        })
      })
      await act(async () => {
        jest.advanceTimersByTime(101)
      })

      document.getSelection()!.collapse(host, 0)
      mockComposedRanges([createStaticRange(textNode, 2, textNode, 7)])

      await act(async () => {
        document.dispatchEvent(new Event('selectionchange'))
        view.rerender(element(1))
      })

      expect(editor.selection).toEqual({
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 7 },
      })
    } finally {
      jest.useRealTimers()
    }
  })
})
