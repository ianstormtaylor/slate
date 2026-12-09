import { createEditor, Node } from 'slate'
import { applyStringDiff, EDITOR_TO_PENDING_DIFFS, StringDiff } from 'slate-dom'
import { withReact } from '../src'

const removeWithPendingDiff = (
  diff: StringDiff,
  offset: number,
  length: number
) => {
  const editor = withReact(createEditor())
  editor.children = [{ children: [{ text: 'abcdefg' }] }]
  EDITOR_TO_PENDING_DIFFS.set(editor, [{ id: 0, path: [0, 0], diff }])

  editor.apply({
    type: 'remove_text',
    path: [0, 0],
    offset,
    text: 'abcdefg'.slice(offset, offset + length),
  })

  const [pending] = EDITOR_TO_PENDING_DIFFS.get(editor)!
  return { pending, text: Node.string(editor) }
}

describe('pending text diffs across remove_text', () => {
  it('moves the start of the diff when the removal covers it', () => {
    // "abcdefg" with "de" pending as "XY", then "bcd" is removed.
    const { pending, text } = removeWithPendingDiff(
      { start: 3, end: 5, text: 'XY' },
      1,
      3
    )

    expect(text).toBe('aefg')
    expect(pending.diff).toEqual({ start: 1, end: 2, text: 'XY' })
    expect(applyStringDiff(text, pending.diff)).toBe('aXYfg')
  })

  it('clamps the end of the diff when the removal runs past it', () => {
    // "abcdefg" with "bc" pending as "XY", then "cdef" is removed.
    const { pending, text } = removeWithPendingDiff(
      { start: 1, end: 3, text: 'XY' },
      2,
      4
    )

    expect(text).toBe('abg')
    expect(pending.diff).toEqual({ start: 1, end: 2, text: 'XY' })
    expect(applyStringDiff(text, pending.diff)).toBe('aXYg')
  })

  it('keeps a pending insertion inside a removed range at the removal', () => {
    // "abcdefg" with "X" pending after "abc", then "bcde" is removed.
    const { pending, text } = removeWithPendingDiff(
      { start: 3, end: 3, text: 'X' },
      1,
      4
    )

    expect(text).toBe('afg')
    expect(pending.diff).toEqual({ start: 1, end: 1, text: 'X' })
    expect(applyStringDiff(text, pending.diff)).toBe('aXfg')
  })

  it('still shifts or shrinks the diff for removals before or inside it', () => {
    expect(
      removeWithPendingDiff({ start: 3, end: 5, text: 'XY' }, 1, 2).pending.diff
    ).toEqual({ start: 1, end: 3, text: 'XY' })
    expect(
      removeWithPendingDiff({ start: 1, end: 5, text: 'XY' }, 2, 2).pending.diff
    ).toEqual({ start: 1, end: 3, text: 'XY' })
    expect(
      removeWithPendingDiff({ start: 1, end: 3, text: 'XY' }, 3, 2).pending.diff
    ).toEqual({ start: 1, end: 3, text: 'XY' })
  })
})
