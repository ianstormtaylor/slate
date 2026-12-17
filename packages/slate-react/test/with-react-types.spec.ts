import { BaseEditor, createEditor, Editor } from 'slate'
import { ReactEditor, withReact } from '../src'
import '../src/custom-types'

const editor = withReact(createEditor())
const editorCheck: Editor & ReactEditor = editor

const withReactPlugin = <T extends Editor>(e: T) => withReact(e)
const pluginEditor = withReactPlugin(createEditor())
const pluginCheck: Editor & ReactEditor = pluginEditor

// @ts-expect-error
const baseEditorOnly = (base: BaseEditor) => withReact(base)

describe('withReact types', () => {
  it('returns an editor with ReactEditor behavior', () => {
    expect(typeof editorCheck.getChunkSize).toBe('function')
    expect(typeof pluginCheck.getChunkSize).toBe('function')
    expect(typeof baseEditorOnly).toBe('function')
  })
})
