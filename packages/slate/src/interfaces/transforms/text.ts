import {
  Editor,
  Element,
  Location,
  Node,
  NodeEntry,
  Range,
  Transforms,
} from '../../index'
import { TextUnit } from '../../types/types'
import { getDefaultInsertLocation } from '../../utils'
import { deleteRangeForInsertion } from '../../utils/delete-range-for-insertion'

/** @hidden @inline */
export interface TextDeleteOptions {
  /**
   * The location to delete content from. Defaults to the current selection. If there is no selection, nothing is deleted.
   */
  at?: Location
  distance?: number
  unit?: TextUnit
  reverse?: boolean
  hanging?: boolean
  voids?: boolean
}

/** @hidden @inline */
export interface InsertFragmentFilterOptions {
  blockEntry: NodeEntry<Element>
}

/** @hidden @inline */
export type InsertFragmentFilter = (
  node: Node,
  options: InsertFragmentFilterOptions
) => boolean

/** @hidden @inline */
export interface TextInsertFragmentOptions {
  /**
   * The location to insert the fragment.
   * @default The current selection. If there is no selection, nothing is deleted.
   */
  at?: Location
  hanging?: boolean
  select?: boolean
  voids?: boolean
  batchDirty?: boolean

  /**
   * Slate calls `filter(node, { blockEntry })` before replacing the selection. `blockEntry` is the block at the start of the target range. For example, if the whole paragraph is selected, the filter still sees its text.
   *
   * Returning `false` skips a node and its descendants. Slate also drops non-void elements whose children were all filtered out. If nothing remains, the document, selection and history stay unchanged.
   */
  filter?: InsertFragmentFilter

  /**
   * After filtering, `shouldPreserve` can keep a block container that would otherwise be unwrapped. Slate calls it only for non-void blocks with block children.
   */
  shouldPreserve?: (node: Element) => boolean
}

/** @hidden @inline */
export interface TextInsertTextOptions {
  select?: boolean
  at?: Location

  /**
   * With `voids: true`, replacing an expanded range also deletes within void content instead of removing the void nodes as atomic units. At an inline boundary, insertion uses the surrounding text in that block, adding the empty text required by normalization if replacement temporarily removes it.
   */
  voids?: boolean
}

export interface TextTransforms {
  /**
   * {@inheritDoc BaseEditor#delete}
   */
  delete(editor: Editor, options?: TextDeleteOptions): void

  /**
   * {@inheritDoc BaseEditor#insertFragment}
   */
  insertFragment(
    editor: Editor,
    fragment: Node[],
    options?: TextInsertFragmentOptions
  ): void

  /**
   * {@inheritDoc BaseEditor#insertText}
   */
  insertText(
    editor: Editor,
    text: string,
    options?: TextInsertTextOptions
  ): void
}

// eslint-disable-next-line no-redeclare
export const TextTransforms: TextTransforms = {
  delete(editor, options) {
    editor.delete(options)
  },
  insertFragment(editor, fragment, options) {
    editor.insertFragment(fragment, options)
  },
  insertText(
    editor: Editor,
    text: string,
    options: TextInsertTextOptions = {}
  ): void {
    Editor.withoutNormalizing(editor, () => {
      const { voids = false, select = false } = options
      let { at = getDefaultInsertLocation(editor) } = options

      if (Location.isPath(at)) {
        at = Editor.range(editor, at)
      }

      if (Location.isRange(at)) {
        if (Range.isCollapsed(at)) {
          at = at.anchor
        } else {
          const end = Range.end(at)
          if (!voids && Editor.void(editor, { at: end })) {
            return
          }
          const hadSelection = editor.selection != null
          const point = deleteRangeForInsertion(editor, at, voids)
          if (!point) return
          at = point
          if (hadSelection && options.select !== false)
            Transforms.select(editor, at)
        }
      }

      if (
        (!voids && Editor.void(editor, { at })) ||
        Editor.elementReadOnly(editor, { at })
      ) {
        return
      }

      const endRef = select ? Editor.pointRef(editor, at) : undefined
      const { path, offset } = at
      let end
      try {
        if (text.length > 0)
          editor.apply({ type: 'insert_text', path, offset, text })
      } finally {
        end = endRef?.unref()
      }
      if (end) Transforms.select(editor, end)
    })
  },
}
