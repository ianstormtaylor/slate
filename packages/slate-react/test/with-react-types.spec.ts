import { BaseEditor, createEditor, Editor } from 'slate'
import { ReactEditor, withReact } from '../src'
// Load the CustomTypes augmentation that declares `Editor: ReactEditor`,
// the same way a user declaration would extend the editor type.
import '../src/custom-types'

// Type test for #6342. `withReact` is generic over `Editor`, like
// `withHistory`, so an `Editor`-typed value keeps its type through the
// call and a value typed only as `BaseEditor` is rejected at the call
// instead of failing later when the result is used as an `Editor`.
// Checked by `yarn lint:typescript`, which builds this test project.
const editor = withReact(createEditor())
const editorCheck: Editor & ReactEditor = editor

const withReactPlugin = <T extends Editor>(e: T) => withReact(e)
const pluginEditor = withReactPlugin(createEditor())
const pluginCheck: Editor & ReactEditor = pluginEditor

// @ts-expect-error BaseEditor is not assignable to Editor
const baseEditorOnly = (base: BaseEditor) => withReact(base)

describe('withReact types', () => {
  it('returns an editor with ReactEditor behavior', () => {
    expect(typeof editorCheck.getChunkSize).toBe('function')
    expect(typeof pluginCheck.getChunkSize).toBe('function')
    expect(typeof baseEditorOnly).toBe('function')
  })
})
