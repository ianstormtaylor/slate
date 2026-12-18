import React from 'react'
import { act, render } from '@testing-library/react'
import { createEditor, Editor, Transforms } from 'slate'
import { Editable, Slate, withReact } from '../src'

const rich = [{ children: [{ text: 'hello', bold: true }] }]
const plain = [{ children: [{ text: 'hello' }] }]

const copy = async (key?: string) => {
  const editor = withReact(createEditor(), key)
  render(
    <Slate editor={editor} initialValue={rich}>
      <Editable />
    </Slate>
  )
  await act(async () => {
    Transforms.select(editor, Editor.range(editor, []))
  })
  const data: Record<string, string> = {}
  editor.setFragmentData({
    getData: type => data[type] ?? '',
    setData: (type, value) => {
      data[type] = value
    },
  } as DataTransfer)
  return data
}

const paste = (data: Record<string, string>, key?: string) => {
  const editor = withReact(createEditor(), key)
  editor.children = [{ children: [{ text: '' }] }]
  Transforms.select(editor, Editor.start(editor, []))
  const transfer: Pick<DataTransfer, 'types' | 'getData'> = {
    types: Object.keys(data),
    getData: type => data[type] ?? '',
  }
  editor.insertData(transfer as DataTransfer)
  return editor.children
}

describe('clipboardFormatKey', () => {
  const encoded = window.btoa(encodeURIComponent(JSON.stringify(rich)))
  const legacy = {
    'text/html': `<span data-slate-fragment="${encoded}">hello</span>`,
    'text/plain': 'hello',
  }

  it('only restores the fragment for the same custom format', async () => {
    const data = await copy('x-notes')
    expect(paste(data, 'x-notes')).toEqual(rich)
    expect(paste(data, 'x-other')).toEqual(plain)
    expect(paste(data)).toEqual(plain)

    delete data['application/x-notes']
    expect(paste(data, 'x-notes')).toEqual(rich)
    expect(paste(data, 'X-Notes')).toEqual(rich)
    expect(paste(data, 'x-notes-extra')).toEqual(plain)
    expect(paste(data)).toEqual(plain)
  })

  it('distinguishes a colon in the key from the HTML separator', async () => {
    const data = await copy('x:notes')
    delete data['application/x:notes']

    expect(paste(data, 'x')).toEqual(plain)
    expect(paste(data, 'x:notes')).toEqual(rich)
    expect(paste(data, 'x%3Anotes')).toEqual(plain)
  })

  it('keeps the default HTML compatible with older editors', async () => {
    const data = await copy()
    const fragment = data['application/x-slate-fragment']
    expect(data['text/html']).toContain(`data-slate-fragment="${fragment}"`)
    delete data['application/x-slate-fragment']
    expect(paste(data)).toEqual(rich)
    expect(paste(data, 'x-notes')).toEqual(plain)
  })

  it('recognizes an older custom copy by its matching MIME payload', () => {
    expect(paste({ ...legacy, 'application/x-notes': encoded })).toEqual(plain)
    expect(paste({ ...legacy, 'application/x-other': 'other' })).toEqual(rich)
  })

  it('accepts an older custom copy only with its matching MIME type', () => {
    expect(
      paste({ ...legacy, 'application/x-notes': encoded }, 'x-notes')
    ).toEqual(rich)
    expect(paste(legacy, 'x-notes')).toEqual(plain)
  })
})
