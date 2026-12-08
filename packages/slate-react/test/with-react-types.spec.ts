import { BaseEditor, createEditor, Editor } from 'slate'
import { ReactEditor, withReact } from '../src'
// Load the CustomTypes augmentation that declares `Editor: ReactEditor`,
// the same way a user declaration would extend the editor type.
import '../src/custom-types'

// Type-level regression test for #6342: `withReact` should be generic over
// `Editor` (the CustomTypes-extended editor type), like `withHistory`, not
// over `BaseEditor`. These assertions are checked by `yarn lint:typescript`,
// which builds the slate-react test project.
type Assert<T extends true> = T
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false

const editor = withReact(createEditor())

type _EditorPreserved = Assert<Equal<typeof editor, Editor & ReactEditor>>

// An editor typed only as `BaseEditor` does not satisfy the `Editor`
// constraint, so this must be a compile error.
// @ts-expect-error BaseEditor is not assignable to Editor
const _baseEditorOnly = (base: BaseEditor) => withReact(base)

describe('withReact types', () => {
  it('returns an editor with ReactEditor behavior', () => {
    expect(typeof editor.getChunkSize).toBe('function')
  })
})
