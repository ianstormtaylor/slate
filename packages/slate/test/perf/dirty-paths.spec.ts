import assert from 'assert'
import { createEditor, Descendant, Editor, Path, Transforms } from 'slate'

const count = 300
const limit = 50 * count

const paragraphs = (): Descendant[] =>
  Array.from({ length: count }, (_, i) => ({
    children: [{ text: `${i}` }, { text: 'bold', bold: true }, { text: 'end' }],
  }))

const commands: Record<string, (editor: Editor) => void> = {
  'addMark merges texts in many paragraphs': editor => {
    Transforms.select(editor, [])
    Editor.addMark(editor, 'bold', true)
  },
  'insertNodes adds many nodes after many dirty paragraphs': editor => {
    Editor.withoutNormalizing(editor, () => {
      Transforms.setNodes(
        editor,
        { type: 'paragraph' },
        { at: [], match: (_, path) => path.length === 1 }
      )
      Transforms.insertNodes(editor, paragraphs(), { at: [count] })
    })
  },
}

for (const [name, command] of Object.entries(commands)) {
  it(`${name} without a pass over all dirty paths for each operation`, () => {
    const editor = createEditor()
    editor.children = paragraphs()

    let keysBuilt = 0
    const { getDirtyPaths } = editor
    editor.getDirtyPaths = op =>
      getDirtyPaths(op).map(path =>
        Object.assign([...path], {
          join: (separator?: string) => {
            keysBuilt++
            return path.join(separator)
          },
        })
      )

    let pathsTransformed = 0
    const { transform } = Path
    Path.transform = (path, op, options) => {
      pathsTransformed++
      return transform(path, op, options)
    }

    try {
      command(editor)
    } finally {
      Path.transform = transform
    }

    assert(pathsTransformed < limit, `${pathsTransformed} paths transformed`)
    assert(keysBuilt < limit, `${keysBuilt} path keys built`)
  })
}
