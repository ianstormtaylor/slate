import assert from 'assert'
import { createEditor, Descendant, Location, Text, Transforms } from 'slate'
import { HistoryEditor, withHistory } from '..'

const paragraph = (...children: Text[]): Descendant => ({
  type: 'paragraph',
  children,
})

const nextTick = () => Promise.resolve()

const setup = async (children: Descendant[], at: Location) => {
  const editor = withHistory(createEditor())
  editor.children = children
  Transforms.select(editor, at)
  await nextTick()
  return editor
}

const type = async (
  editor: Awaited<ReturnType<typeof setup>>,
  text: string
) => {
  for (const character of text) {
    editor.insertText(character)
    await nextTick()
  }
}

const point = (path: number[], offset: number) => ({ path, offset })

describe('merging typed text', () => {
  const marked: [string, Descendant[], number, Descendant[]][] = [
    [
      'inside plain text',
      [paragraph({ text: 'ab' })],
      1,
      [paragraph({ text: 'a' }, { text: 'typed', bold: true }, { text: 'b' })],
    ],
    [
      'in an empty paragraph',
      [paragraph({ text: '' })],
      0,
      [paragraph({ text: 'typed', bold: true })],
    ],
  ]

  for (const [name, before, offset, after] of marked) {
    it(`undoes and redoes typing with a new mark ${name} in one step`, async () => {
      const editor = await setup(before, point([0, 0], offset))
      editor.addMark('bold', true)
      await type(editor, 'typed')
      assert.deepStrictEqual(editor.children, after)

      editor.undo()
      assert.deepStrictEqual(editor.children, before)
      editor.redo()
      assert.deepStrictEqual(editor.children, after)
    })
  }

  const replaced: [string, Descendant[], number[]][] = [
    [
      'a bold word',
      [paragraph({ text: 'ab' }, { text: 'cd', bold: true }, { text: 'ef' })],
      [0, 2],
    ],
    [
      'the end of a paragraph',
      [paragraph({ text: 'abcd' }), paragraph({ text: 'ef' })],
      [1, 0],
    ],
  ]

  for (const [name, before, focus] of replaced) {
    it(`undoes typing over a selection across ${name} in one step`, async () => {
      const editor = await setup(before, {
        anchor: point([0, 0], 1),
        focus: point(focus, 1),
      })
      await type(editor, 'typed')
      assert.deepStrictEqual(editor.children, [paragraph({ text: 'atypedf' })])

      editor.undo()
      assert.deepStrictEqual(editor.children, before)
    })
  }

  it('undoes typing with a new mark in one step when a remote edit moves it', async () => {
    const before = [paragraph({ text: 'ab' })]
    const editor = await setup(before, point([0, 0], 2))
    editor.addMark('bold', true)
    await type(editor, 'x')
    const remote = paragraph({ text: 'remote' })
    HistoryEditor.withoutSaving(editor, () =>
      Transforms.insertNodes(editor, remote, { at: [0] })
    )
    await type(editor, 'yz')

    editor.undo()
    assert.deepStrictEqual(editor.children, [remote, ...before])
  })

  it('keeps typing apart from the pasted text before it', async () => {
    const editor = await setup([paragraph({ text: 'a' })], point([0, 0], 1))
    editor.insertFragment([paragraph({ text: 'pasted', bold: true })])
    await nextTick()
    const pasted = editor.children
    await type(editor, 'typed')

    editor.undo()
    assert.deepStrictEqual(editor.children, pasted)
  })

  it('keeps typing with a mark apart from typing elsewhere', async () => {
    const editor = await setup([paragraph({ text: 'ab' })], point([0, 0], 2))
    editor.addMark('bold', true)
    await type(editor, 'x')
    const typed = editor.children
    Transforms.select(editor, point([0, 0], 0))
    await type(editor, 'y')

    editor.undo()
    assert.deepStrictEqual(editor.children, typed)
  })
})
