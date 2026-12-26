import assert from 'assert'
import { createEditor, Descendant, Editor, Path, Transforms } from 'slate'

const COUNT = 500

const block = (): Descendant => ({ children: [{ text: 'word' }] })

const batches: Record<string, (editor: Editor) => void> = {
  'insert nodes': editor => {
    for (let i = 0; i < COUNT; i++) {
      Transforms.insertNodes(editor, block(), { at: [0] })
    }
  },
  'split nodes': editor => {
    for (let i = COUNT - 1; i >= 0; i--) {
      Transforms.splitNodes(editor, { at: { path: [i, 0], offset: 2 } })
    }
  },
  'merge nodes': editor => {
    for (let i = COUNT - 1; i > 0; i -= 2) {
      Transforms.mergeNodes(editor, { at: [i] })
    }
  },
  'move nodes': editor => {
    for (let i = 0; i < COUNT; i++) {
      Transforms.moveNodes(editor, { at: [COUNT - 1], to: [i] })
    }
  },
}

describe('dirty paths in a long batch', () => {
  for (const [name, run] of Object.entries(batches)) {
    it(`does not transform every dirty path on every operation: ${name}`, () => {
      const editor = createEditor()
      editor.children = Array.from({ length: COUNT }, block)
      const { transform } = Path
      let transforms = 0
      let batchTransforms = 0
      Path.transform = (...args) => {
        transforms++
        return transform(...args)
      }

      try {
        Editor.withoutNormalizing(editor, () => {
          run(editor)
          batchTransforms = transforms
        })
      } finally {
        Path.transform = transform
      }

      assert(
        batchTransforms < COUNT * 10,
        `${COUNT} operations made ${batchTransforms} path transforms`
      )
    })
  }
})
